const jwt = require('jsonwebtoken');

const generateToken = (id) => {
    return jwt.sign(
        { id },
        process.env.JWT_SECRET,
        { expiresIn: "1d" } // You can change to "7d" or "1h" depending on your app
    );
};

module.exports = generateToken;
