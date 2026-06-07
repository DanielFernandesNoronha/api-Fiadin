const bcrypt = require('bcrypt');

async function test() {
  const isMatch = await bcrypt.compare('123456', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW');
  console.log("Match provided hash:", isMatch);
  
  const salt = await bcrypt.genSalt(10);
  const newHash = await bcrypt.hash('123456', salt);
  console.log("New generated hash for 123456:", newHash);
}

test();
