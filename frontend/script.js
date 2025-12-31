function find() {
  const email = document.getElementById('email').value;

  fetch('/api/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  })
  .then(res => res.json())
  .then(data => {
    document.getElementById('result').innerText =
      data.valid ? `Hello ${data.name}` : 'Email not found';
  });
}
