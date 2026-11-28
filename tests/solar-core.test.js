const test = require("node:test");
const assert = require("node:assert/strict");

const {
  calculateSystemSizing,
  calculateSubsidy,
  calculateMonthlyProduction,
} = require("../solar-core.js");

test("sizes whole panels for estimated demand when roof space is sufficient", () => {
  const result = calculateSystemSizing({
    monthlyBill: 1500,
    tariff: 5,
    solarHours: 5,
    roofArea: 1000,
  });

  assert.equal(result.idealPanels, 5);
  assert.equal(result.panels, 5);
  assert.equal(result.systemKw, 2.7);
  assert.equal(result.roofLimited, false);
  assert.equal(result.panelAreaNeeded, 140);
});

test("caps panel count when roof area cannot support the demand estimate", () => {
  const result = calculateSystemSizing({
    monthlyBill: 1500,
    tariff: 5,
    solarHours: 5,
    roofArea: 200,
  });

  assert.equal(result.idealPanels, 5);
  assert.equal(result.maxPanelsByRoof, 4);
  assert.equal(result.panels, 4);
  assert.equal(result.systemKw, 2.16);
  assert.equal(result.roofLimited, true);
});

test("keeps a minimum one-panel estimate for a small positive bill", () => {
  const result = calculateSystemSizing({
    monthlyBill: 1,
    tariff: 5,
    solarHours: 5,
    roofArea: 500,
  });

  assert.equal(result.panels, 1);
  assert.equal(result.systemKw, 0.54);
});

test("rejects missing or invalid sizing inputs", () => {
  assert.throws(() => calculateSystemSizing(null), TypeError);
  assert.throws(
    () => calculateSystemSizing({ monthlyBill: 100, tariff: 0, solarHours: 5, roofArea: 100 }),
    /tariff must be a positive finite number/
  );
  assert.throws(
    () => calculateSystemSizing({ monthlyBill: 100, tariff: 5, solarHours: 5, roofArea: -1 }),
    /roofArea must be a positive finite number/
  );
});

test("calculates the illustrative subsidy at each slab boundary", () => {
  assert.deepEqual(calculateSubsidy(0), { amount: 0, eligibleKw: 0, isCapped: false });
  assert.equal(calculateSubsidy(1).amount, 30000);
  assert.equal(calculateSubsidy(2).amount, 60000);
  assert.equal(calculateSubsidy(2.5).amount, 69000);
  assert.deepEqual(calculateSubsidy(3), { amount: 78000, eligibleKw: 3, isCapped: false });
  assert.deepEqual(calculateSubsidy(5), { amount: 78000, eligibleKw: 3, isCapped: true });
});

test("rejects negative or non-finite subsidy capacities", () => {
  assert.throws(() => calculateSubsidy(-0.5), RangeError);
  assert.throws(() => calculateSubsidy(Number.NaN), RangeError);
});

test("returns twelve non-negative monthly generation estimates", () => {
  const monthly = calculateMonthlyProduction(1200);

  assert.equal(monthly.length, 12);
  assert.ok(monthly.every((value) => Number.isInteger(value) && value >= 0));
  assert.ok(Math.abs(monthly.reduce((sum, value) => sum + value, 0) - 1200) <= 6);
});

test("supports zero generation and rejects invalid yearly totals", () => {
  assert.deepEqual(calculateMonthlyProduction(0), Array(12).fill(0));
  assert.throws(() => calculateMonthlyProduction(-1), RangeError);
  assert.throws(() => calculateMonthlyProduction(Number.POSITIVE_INFINITY), RangeError);
});
