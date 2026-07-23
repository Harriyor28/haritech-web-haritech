/* 
   Haritech Calendar Booking JS
   Handles calendar generation, slot fetching, active selection styling, and AJAX booking submissions.
*/

document.addEventListener('DOMContentLoaded', () => {
  const calendarTitle = document.getElementById('calendar-title');
  const calendarDaysContainer = document.getElementById('calendar-days');
  const prevMonthBtn = document.getElementById('prev-month');
  const nextMonthBtn = document.getElementById('next-month');
  const slotsSection = document.getElementById('slots-section');
  const slotsGrid = document.getElementById('slots-grid');
  
  const formCard = document.getElementById('booking-form-card');
  const formPlaceholder = document.getElementById('form-placeholder');
  const bookingForm = document.getElementById('booking-form');
  const successOverlay = document.getElementById('success-overlay');

  if (!calendarDaysContainer) return;

  const today = new Date();
  let currentYear = today.getFullYear();
  let currentMonth = today.getMonth(); // 0-indexed

  let selectedDateStr = '';
  let selectedSlotTime = '';

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Helper: Format date to YYYY-MM-DD
  function formatDate(year, month, day) {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  }

  // Draw the Calendar Grid
  function renderCalendar(year, month) {
    calendarDaysContainer.innerHTML = '';
    calendarTitle.textContent = `${monthNames[month]} ${year}`;

    // Get first day of the month
    const firstDayIndex = new Date(year, month, 1).getDay(); // Sunday = 0
    // Get total days in month
    const totalDays = new Date(year, month + 1, 0).getDate();

    // Render empty slots for days of previous month
    for (let i = 0; i < firstDayIndex; i++) {
      const emptyCell = document.createElement('div');
      emptyCell.classList.add('calendar-day-cell', 'disabled');
      calendarDaysContainer.appendChild(emptyCell);
    }

    // Render days of current month
    for (let day = 1; day <= totalDays; day++) {
      const dayCell = document.createElement('div');
      dayCell.classList.add('calendar-day-cell');
      dayCell.textContent = day;

      const dateStr = formatDate(year, month, day);
      const cellDate = new Date(year, month, day, 23, 59, 59); // end of day boundary

      // Check if day is today
      if (
        day === today.getDate() &&
        month === today.getMonth() &&
        year === today.getFullYear()
      ) {
        dayCell.classList.add('today');
      }

      // Disable past dates
      if (cellDate < today && !(day === today.getDate() && month === today.getMonth() && year === today.getFullYear())) {
        dayCell.classList.add('disabled');
      } else {
        // Active click listener
        dayCell.addEventListener('click', () => {
          // Reset previous selected day styling
          const activeSelected = calendarDaysContainer.querySelector('.selected');
          if (activeSelected) activeSelected.classList.remove('selected');

          dayCell.classList.add('selected');
          selectedDateStr = dateStr;
          
          // Show slot selection section
          fetchAvailableSlots(dateStr);
        });
      }

      // Restore selected day highlighting if user changes month and returns
      if (selectedDateStr === dateStr) {
        dayCell.classList.add('selected');
      }

      calendarDaysContainer.appendChild(dayCell);
    }

    // Handle button disabled states
    const minDateLimit = new Date(today.getFullYear(), today.getMonth(), 1);
    const viewDate = new Date(year, month, 1);
    prevMonthBtn.disabled = viewDate <= minDateLimit;
  }

  // Fetch slot availability from API
  async function fetchAvailableSlots(dateStr) {
    slotsSection.style.display = 'block';
    slotsGrid.innerHTML = '<p style="grid-column: span 3; text-align:center;">Loading slots...</p>';
    
    // Hide form or booking card to reset
    bookingForm.style.display = 'none';
    formPlaceholder.style.display = 'block';

    try {
      const response = await fetch(`/api/slots?date=${dateStr}`);
      const data = await response.json();

      slotsGrid.innerHTML = '';
      
      if (!data.slots || data.slots.length === 0) {
        slotsGrid.innerHTML = '<p style="grid-column: span 3; text-align:center;">No slots available.</p>';
        return;
      }

      data.slots.forEach(slot => {
        const slotBtn = document.createElement('button');
        slotBtn.classList.add('slot-btn');
        slotBtn.textContent = slot.time;

        if (!slot.available) {
          slotBtn.classList.add('disabled');
          slotBtn.disabled = true;
        } else {
          slotBtn.addEventListener('click', () => {
            // Style active slot select
            const activeSlot = slotsGrid.querySelector('.selected');
            if (activeSlot) activeSlot.classList.remove('selected');

            slotBtn.classList.add('selected');
            selectedSlotTime = slot.time;

            // Pre-fill form values and reveal form card
            showBookingForm(dateStr, slot.time);
          });
        }

        slotsGrid.appendChild(slotBtn);
      });
      
      // Auto-scroll to slots container
      slotsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    } catch (err) {
      slotsGrid.innerHTML = '<p style="grid-column: span 3; text-align:center; color: var(--color-secondary);">Error loading slots.</p>';
    }
  }

  // Pre-fill & Display Booking Inputs
  function showBookingForm(date, time) {
    formPlaceholder.style.display = 'none';
    bookingForm.style.display = 'block';
    
    // Display preview text
    const previewEl = document.getElementById('booking-preview-text');
    previewEl.innerHTML = `Date: <strong>${date}</strong> at <strong>${time}</strong>`;

    // Fill hidden inputs
    document.getElementById('form-date').value = date;
    document.getElementById('form-time').value = time;
  }

  // Month navigation triggers
  prevMonthBtn.addEventListener('click', () => {
    currentMonth--;
    if (currentMonth < 0) {
      currentMonth = 11;
      currentYear--;
    }
    renderCalendar(currentYear, currentMonth);
  });

  nextMonthBtn.addEventListener('click', () => {
    currentMonth++;
    if (currentMonth > 11) {
      currentMonth = 0;
      currentYear++;
    }
    renderCalendar(currentYear, currentMonth);
  });

  // Handle Form Submission
  if (bookingForm) {
    bookingForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = document.getElementById('client-name').value;
      const email = document.getElementById('client-email').value;
      const phone = document.getElementById('client-phone').value;
      const category = document.getElementById('client-category').value;
      const notes = document.getElementById('client-notes').value;
      const date = document.getElementById('form-date').value;
      const time = document.getElementById('form-time').value;

      const submitBtn = bookingForm.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';

      try {
        const response = await fetch('/api/book', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ name, email, phone, category, date, time, notes })
        });

        const result = await response.json();

        if (response.ok && result.success) {
          // Pre-fill Success Screen
          document.getElementById('success-ref').textContent = result.booking.id;
          document.getElementById('success-date').textContent = result.booking.date;
          document.getElementById('success-time').textContent = result.booking.time;
          document.getElementById('success-category').textContent = result.booking.category;
          document.getElementById('success-name').textContent = result.booking.name;

          // Reveal success pane
          successOverlay.style.display = 'flex';
          
          // Clear inputs
          bookingForm.reset();
        } else {
          alert(result.error || 'Failed to submit booking. Please try another slot.');
          submitBtn.disabled = false;
          submitBtn.innerHTML = 'Confirm Appointment';
        }
      } catch (err) {
        alert('A connection error occurred. Please try again.');
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Confirm Appointment';
      }
    });
  }

  // Set initial pre-fill category if present in query param
  const urlParams = new URLSearchParams(window.location.search);
  const serviceParam = urlParams.get('service');
  if (serviceParam) {
    const catSelect = document.getElementById('client-category');
    if (catSelect) {
      if (serviceParam === 'solar-energy') {
        catSelect.value = 'Solar & Energy System Audit';
      } else if (serviceParam === 'business-consult') {
        catSelect.value = 'Strategic Business Consultation';
      }
    }
  }

  // Draw initial state
  renderCalendar(currentYear, currentMonth);
});
