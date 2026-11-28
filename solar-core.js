/* Shared, dependency-free calculation functions for the Solarex browser app.
 * The same functions are loaded in Node.js tests through CommonJS.
 */
(function attachSolarCore(root, factory) {
  const api = factory();

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.SolarCore = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function createSolarCore() {
  const ASSUMPTIONS = Object.freeze({
    panelWatt: 540,
    panelAreaSqFt: 28,
    costPerKw: 65000,
    roofSqFtPerKw: 90,
    performanceRatio: 0.78,
    co2KgPerUnit: 0.71,
  });

  const MONTHLY_SOLAR_FACTORS = Object.freeze([
    0.98, 1.05, 1.12, 1.1, 1.06, 0.86,
    0.68, 0.7, 0.86, 1.02, 1.04, 0.98,
  ]);

  function requirePositiveFinite(value, name) {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
      throw new RangeError(name + " must be a positive finite number.");
    }
  }

  function requireNonNegativeFinite(value, name) {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
      throw new RangeError(name + " must be a finite number greater than or equal to zero.");
    }
  }

  function calculateSystemSizing(input) {
    if (!input || typeof input !== "object") {
      throw new TypeError("Sizing input must be an object.");
    }

    const { monthlyBill, tariff, solarHours, roofArea } = input;
    requirePositiveFinite(monthlyBill, "monthlyBill");
    requirePositiveFinite(tariff, "tariff");
    requirePositiveFinite(solarHours, "solarHours");
    requirePositiveFinite(roofArea, "roofArea");

    const monthlyUnits = monthlyBill / tariff;
    const monthlyUnitsPerKw = solarHours * ASSUMPTIONS.performanceRatio * 30;
    const idealKw = monthlyUnits / monthlyUnitsPerKw;
    const roofLimitedKw = roofArea / ASSUMPTIONS.roofSqFtPerKw;

    // Round demand up to whole panels, then cap the count using the roof allowance.
    const idealPanels = Math.max(1, Math.ceil((idealKw * 1000) / ASSUMPTIONS.panelWatt));
    const maxPanelsByRoof = Math.max(
      1,
      Math.floor((roofLimitedKw * 1000) / ASSUMPTIONS.panelWatt)
    );
    const panels = Math.min(idealPanels, maxPanelsByRoof);
    const systemKw = (panels * ASSUMPTIONS.panelWatt) / 1000;
    const panelAreaNeeded = panels * ASSUMPTIONS.panelAreaSqFt;

    return {
      monthlyUnits,
      idealKw,
      roofLimitedKw,
      idealPanels,
      maxPanelsByRoof,
      panels,
      systemKw,
      panelAreaNeeded,
      roofLimited: maxPanelsByRoof < idealPanels,
    };
  }

  function calculateSubsidy(systemKw) {
    requireNonNegativeFinite(systemKw, "systemKw");

    const eligibleKw = Math.min(systemKw, 3);
    const firstTwoKw = Math.min(eligibleKw, 2) * 30000;
    const thirdKw = Math.min(Math.max(eligibleKw - 2, 0), 1) * 18000;
    const amount = Math.min(firstTwoKw + thirdKw, 78000);

    return {
      amount,
      eligibleKw,
      isCapped: systemKw > 3,
    };
  }

  function calculateMonthlyProduction(yearlyUnits) {
    requireNonNegativeFinite(yearlyUnits, "yearlyUnits");

    const factorTotal = MONTHLY_SOLAR_FACTORS.reduce((sum, factor) => sum + factor, 0);
    return MONTHLY_SOLAR_FACTORS.map((factor) => Math.round((yearlyUnits * factor) / factorTotal));
  }

  return Object.freeze({
    ASSUMPTIONS,
    MONTHLY_SOLAR_FACTORS,
    calculateSystemSizing,
    calculateSubsidy,
    calculateMonthlyProduction,
  });
});
