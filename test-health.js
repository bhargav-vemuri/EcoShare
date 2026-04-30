fetch('http://localhost:5000/api/health')
  .then(res => res.text())
  .then(text => {
    console.log("Status:", text);
    process.exit(0);
  })
  .catch(err => {
    console.error("Error:", err.message);
    process.exit(1);
  });
