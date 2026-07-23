/* 
   Haritech Solar Energy Load Calculator JavaScript
   Computes load requirements, battery storage capacity (kWh), and solar array (Watts).
*/

document.addEventListener('DOMContentLoaded', () => {
  const calcInputs = document.querySelectorAll('.calc-input');
  
  const totalLoadEl = document.getElementById('total-load');
  const dailyEnergyEl = document.getElementById('daily-energy');
  const inverterSizeEl = document.getElementById('inverter-size');
  const batterySizeEl = document.getElementById('battery-size');
  const solarPanelEl = document.getElementById('solar-panel');

  if (!calcInputs || calcInputs.length === 0) return;

  function calculateSolarLoad() {
    let totalWattage = 0;
    let totalDailyWh = 0;

    const rows = document.querySelectorAll('.appliance-row[data-wattage]');
    
    rows.forEach(row => {
      const defaultWattage = parseFloat(row.getAttribute('data-wattage'));
      const qtyInput = row.querySelector('.calc-qty');
      const hoursInput = row.querySelector('.calc-hours');
      const wattInput = row.querySelector('.calc-watts'); // custom watt override

      const qty = parseInt(qtyInput.value) || 0;
      const hours = parseFloat(hoursInput.value) || 0;
      const wattage = parseFloat(wattInput.value) || defaultWattage;

      if (qty > 0) {
        totalWattage += qty * wattage;
        totalDailyWh += qty * wattage * hours;
      }
    });

    // Calculations & Recommendations
    
    // 1. Inverter Sizing: Add 25% safety margin for surge/startup currents
    // e.g., if total wattage is 2000W, recommended inverter is 2500W (2.5 kW)
    let recommendedInverter = 0;
    if (totalWattage > 0) {
      recommendedInverter = (totalWattage * 1.25) / 1000; // convert to kW
      // Set a minimum threshold for inverter size
      if (recommendedInverter < 1.0) recommendedInverter = 1.0; 
    }

    // 2. Battery Storage: Daily Wh * 1.3 (for depth of discharge buffer) / 1000 -> kWh
    // E.g. if daily usage is 3000Wh, battery requirement is 3.9 kWh
    const recommendedBatteryKwh = totalDailyWh > 0 ? (totalDailyWh * 1.3) / 1000 : 0;

    // 3. Solar Panel Sizing: Daily Wh / 4.5 (average peak sun hours in West Africa) * 1.3 (system losses coefficient)
    // E.g., if daily Wh is 3000Wh, we need 3000 / 4.5 * 1.3 = 866 Watts of solar panels
    const recommendedSolarWatts = totalDailyWh > 0 ? (totalDailyWh / 4.5) * 1.3 : 0;

    // Render results
    totalLoadEl.textContent = `${totalWattage.toLocaleString()} W`;
    dailyEnergyEl.textContent = `${(totalDailyWh / 1000).toFixed(2)} kWh / Day`;
    inverterSizeEl.textContent = totalWattage > 0 ? `${recommendedInverter.toFixed(1)} kW (approx. ${Math.ceil(recommendedInverter * 1.2)} kVA)` : '0.0 kW';
    batterySizeEl.textContent = recommendedBatteryKwh > 0 ? `${recommendedBatteryKwh.toFixed(2)} kWh` : '0.00 kWh';
    solarPanelEl.textContent = recommendedSolarWatts > 0 ? `${Math.ceil(recommendedSolarWatts)} Watts (e.g. ${Math.ceil(recommendedSolarWatts / 450)}x 450W panels)` : '0 Watts';
  }

  // Bind key and change listeners to inputs
  calcInputs.forEach(input => {
    input.addEventListener('input', calculateSolarLoad);
    input.addEventListener('change', calculateSolarLoad);
  });

  // Run initial calculation
  calculateSolarLoad();
});
