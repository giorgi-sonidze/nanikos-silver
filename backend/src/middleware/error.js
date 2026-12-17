const multer = require('multer');

function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ message: `ფაილის ატვირთვის შეცდომა: ${err.message}` });
  }

  if (err && err.message && err.message.includes('ფორმატის')) {
    return res.status(400).json({ message: err.message });
  }

  console.error(err);
  return res.status(err.status || 500).json({
    message: err.message || 'სერვერის შიდა შეცდომა',
  });
}

module.exports = errorHandler;