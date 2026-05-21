const jwt = require('jsonwebtoken');
const User = require('../Models/user.js');
const redisClient = require('../config/redis');

const authMiddleware = (requiredRole) => async (req, res, next) => {
    try {
        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({
                message: "You are not authorized",
                success: false,
            });
        }

        try {
            const isBlocked = await redisClient.exists(`token:${token}`);
            if (isBlocked) {
                return res.status(401).json({
                    message: "Token has been revoked please check again",
                    success: false,
                });
            }
        } catch (redisError) {
            console.error("Redis error:", redisError);
        }

        const payload = jwt.verify(token, process.env.JWT_SECRET);
        const { _id } = payload;

        const user = await User.findById(_id);

        if (!user) {
            return res.status(404).json({
                message: "User doesn't exist",
                success: false,
            });
        }

        if (user.role !== requiredRole) {
            return res.status(403).json({
                message: `Access denied. ${requiredRole.charAt(0).toUpperCase() + requiredRole.slice(1)} only.`,
                success: false,
            });
        }

        req.user = user;
        next();

    } catch (error) {
        const statusCode = error.name === 'JsonWebTokenError' ? 401 : 500;
        return res.status(statusCode).json({
            message: "Authentication failed",
            error: error.message,
            success: false,
        });
    }
};

module.exports = authMiddleware;
