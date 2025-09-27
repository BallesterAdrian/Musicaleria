document.addEventListener('DOMContentLoaded', async () => {
  const calendarEl = document.getElementById('calendar');
  const userRole = localStorage.getItem('userRole'); // 'comun', 'artista', 'admin'
  const userEmail = localStorage.getItem('userEmail');
  const userId = localStorage.getItem('userId');

  if (!userId) {
    console.error('userId ausente en localStorage');
  } else {
    console.log('userId cargado:', userId);
  }

  // Modal y formulario
  const modal = document.getElementById('eventModal');
  const closeModalBtn = document.getElementById('closeModal');
  const eventForm = document.getElementById('eventForm');
  const eventDateInput = document.getElementById('eventDate');

  let selectedDate = null;
  let selectedEvent = null;

  const openModal = (dateStr) => {
    selectedDate = dateStr;
    eventDateInput.value = dateStr + "T00:00";
    modal.style.display = 'block';
  };

  const closeModal = () => {
    modal.style.display = 'none';
    eventForm.reset();
    selectedDate = null;
    selectedEvent = null;
  };

  closeModalBtn.addEventListener('click', closeModal);
  window.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  const calendar = new FullCalendar.Calendar(calendarEl, {
    initialView: 'dayGridMonth',
    initialDate: new Date(),
    selectable: true,
    editable: userRole === 'artista' || userRole === 'admin',

    dateClick: (info) => {
      if (userRole === 'artista' || userRole === 'admin') {
        openModal(info.dateStr);
      }
    },

    eventClick: async (info) => {
      const ev = info.event;
      const props = ev.extendedProps;
      selectedEvent = ev;

      let modalContent = `📌 Evento: ${ev.title}
📅 Fecha: ${ev.start.toLocaleString()}
📍 Lugar: ${props.location || 'No definido'}
🎟️ Modalidad: ${props.modality || 'No definida'}
💲 Precio: ${props.price || 'Gratis'}
🔗 Tickets: ${props.ticket_link || 'No hay link'}
🖼️ Flyer: ${props.flyer_link || 'No hay link'}`;

      if (userRole === 'comun') {
        const join = confirm(modalContent + "\n\n¿Querés anotarte al evento?");
        if (join) {
          try {
            const res = await fetch(`http://localhost:3000/api/events/${ev.id}/join`, {
              method: 'POST',
              headers: { 'x-user-email': userEmail }
            });
            if (res.ok) alert('Te anotaste al evento');
            else alert('Error al anotarte');
          } catch (err) { console.error(err); }
        } else {
          const leave = confirm("¿Querés abandonar el evento?");
          if (leave) {
            try {
              const res = await fetch(`http://localhost:3000/api/events/${ev.id}/join`, {
                method: 'DELETE',
                headers: { 'x-user-email': userEmail }
              });
              if (res.ok) alert('Abandonaste el evento');
              else alert('Error al abandonar');
            } catch (err) { console.error(err); }
          }
        }
      } else if (userRole === 'artista' || userRole === 'admin') {
        const action = prompt(modalContent + "\n\nEditar evento (E) / Borrar evento (B) / Cancelar (C)", "C");
        if (action?.toUpperCase() === 'B') {
          try {
            const res = await fetch(`http://localhost:3000/api/events/${ev.id}`, {
              method: 'DELETE',
              headers: { 'x-user-email': userEmail, 'x-user-role': userRole }
            });
            if (res.ok) {
              ev.remove();
              alert('Evento eliminado');
            } else alert('No se pudo borrar evento');
          } catch (err) { console.error(err); }
        } else if (action?.toUpperCase() === 'E') {
          selectedDate = ev.startStr.split('T')[0];
          eventDateInput.value = ev.startStr;
          document.getElementById('eventTitle').value = ev.title;
          document.getElementById('eventPlace').value = props.location;
          document.getElementById('eventModality').value = props.modality;
          document.getElementById('eventPrice').value = props.price;
          document.getElementById('ticketLink').value = props.ticket_link;
          document.getElementById('flyerLink').value = props.flyer_link;
          modal.style.display = 'block';
        }
      }
    },

    events: async (fetchInfo, successCallback, failureCallback) => {
    try {
      console.log("📅 fetchInfo:", fetchInfo); // <-- para debug

      const res = await fetch(
        `http://localhost:3000/api/events/list?start=${fetchInfo.startStr}&end=${fetchInfo.endStr}`
      );
      const events = await res.json();

      console.log("Eventos recibidos del backend:", events);

            const mapped = events.map(ev => {
        let datePart = ev.event_date.split("T")[0]; // solo YYYY-MM-DD
        let timePart = ev.event_time || "00:00:00"; // hora desde DB o por defecto
        let startDate = `${datePart}T${timePart}`;

        return {
          id: ev.id,
          title: ev.title,
          start: startDate,
          extendedProps: {
            location: ev.location,
            modality: ev.modality,
            price: ev.price,
            ticket_link: ev.ticket_link,
            flyer_link: ev.flyer_link,
            created_by: ev.created_by
          }
        };
      });

      console.log("Eventos mapeados para FullCalendar:", mapped);
      successCallback(mapped);
    } catch (err) {
      console.error("Error cargando eventos:", err);
      failureCallback(err);
    }
  }

  });

  calendar.render();

  // Guardar o actualizar evento
  eventForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const datetimeValue = document.getElementById('eventDate').value; // tipo "YYYY-MM-DDTHH:MM"
    const [datePart, timePart] = datetimeValue.split('T');

    if (!userId) {
      alert('No se encontró tu ID, revisa login');
      return;
    }

    const eventData = {
      title: document.getElementById('eventTitle').value,
      event_date: datePart,
      event_time: timePart,
      location: document.getElementById('eventPlace').value,
      modality: document.getElementById('eventModality').value,
      price: document.getElementById('eventPrice').value,
      ticket_link: document.getElementById('ticketLink').value,
      flyer_link: document.getElementById('flyerLink').value,
      created_by: userId
    };

    console.log('Datos a guardar:', eventData);

    try {
      const url = selectedEvent ? `http://localhost:3000/api/events/${selectedEvent.id}` : 'http://localhost:3000/api/events/add';
      const method = selectedEvent ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'x-user-email': userEmail,
          'x-user-role': userRole
        },
        body: JSON.stringify(eventData)
      });

      const result = await res.json();
      console.log('Respuesta del backend:', result);

      if (res.ok) {
        if (selectedEvent) {
          selectedEvent.setProp('title', eventData.title);
          selectedEvent.setStart(eventData.event_date + 'T' + (eventData.event_time || '00:00'));
          selectedEvent.setExtendedProp('location', eventData.location);
          selectedEvent.setExtendedProp('modality', eventData.modality);
          selectedEvent.setExtendedProp('price', eventData.price);
          selectedEvent.setExtendedProp('ticket_link', eventData.ticket_link);
          selectedEvent.setExtendedProp('flyer_link', eventData.flyer_link);
        } else {
          calendar.addEvent({
            id: result.eventId,
            title: eventData.title,
            start: eventData.event_date + 'T' + (eventData.event_time || '00:00'),
            extendedProps: {
              location: eventData.location,
              modality: eventData.modality,
              price: eventData.price,
              ticket_link: eventData.ticket_link,
              flyer_link: eventData.flyer_link
            }
          });
        }
        alert('Evento guardado correctamente');
        closeModal();
      } else {
        alert(result.error || 'Error guardando evento');
      }
    } catch (err) { console.error('Error guardando evento:', err); }
  });
});
