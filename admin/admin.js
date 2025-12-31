const ADMIN_SECRET = prompt('Enter Admin Secret');

function uploadCSV() {
  const form = new FormData();
  form.append('csv_topics', document.getElementById('csv').files[0]);

  fetch('/api/upload-csv', {
    method: 'POST',
    headers: { 'x-admin-secret': ADMIN_SECRET },
    body: form
  });
}

function uploadTemplate() {
  const form = new FormData();
  form.append('template', document.getElementById('template').files[0]);

  fetch('/api/upload-template', {
    method: 'POST',
    headers: { 'x-admin-secret': ADMIN_SECRET },
    body: form
  });
}
