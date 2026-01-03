import net from 'net';

/**
 * Find an available port starting from the given port number
 * @param {number} startPort - The port to start checking from
 * @param {number} maxTries - Maximum number of ports to try
 * @returns {Promise<number>} - The available port number
 */
export function findAvailablePort(startPort = 5000, maxTries = 50) {
  return new Promise((resolve, reject) => {
    let currentPort = parseInt(startPort);
    let attempts = 0;

    function tryPort(port) {
      if (attempts >= maxTries) {
        reject(new Error(`Could not find an available port after trying ${maxTries} ports starting from ${startPort}. Last port tried: ${port - 1}`));
        return;
      }

      const server = net.createServer();
      
      // Set a timeout to avoid hanging
      const timeout = setTimeout(() => {
        server.close();
        attempts++;
        console.log(`⏰ Port ${port} check timeout, trying ${port + 1}...`);
        tryPort(port + 1);
      }, 1000);

      server.listen(port, '127.0.0.1', () => {
        clearTimeout(timeout);
        const actualPort = server.address().port;
        server.close(() => {
          console.log(`✅ Port ${actualPort} is available`);
          resolve(actualPort);
        });
      });

      server.on('error', (err) => {
        clearTimeout(timeout);
        attempts++;
        if (err.code === 'EADDRINUSE') {
          console.log(`❌ Port ${port} is in use, trying ${port + 1}...`);
          tryPort(port + 1);
        } else if (err.code === 'EACCES') {
          console.log(`❌ Port ${port} access denied, trying ${port + 1}...`);
          tryPort(port + 1);
        } else {
          console.error(`❌ Unexpected error checking port ${port}:`, err.message);
          reject(err);
        }
      });
    }

    console.log(`🔍 Starting port scan from ${currentPort}...`);
    tryPort(currentPort);
  });
}

/**
 * Check if a port is available
 * @param {number} port - The port to check
 * @returns {Promise<boolean>} - True if port is available
 */
export function isPortAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    
    server.listen(port, '127.0.0.1', () => {
      server.close(() => {
        resolve(true);
      });
    });

    server.on('error', () => {
      resolve(false);
    });
  });
}