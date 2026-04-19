const bcrypt = require('bcrypt');
async function test() {
    const isMatch = await bcrypt.compare('password123', '$2b$10$drvu.5hu6WFoiF954Xs9e.13kqSkoZ0NQRg/3THGLPi0SBTaweVDW');
    console.log('password123 matches:', isMatch);
}
test();
