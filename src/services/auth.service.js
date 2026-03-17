const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');

const generateToken = (userId) => {
    return jwt.sign({ userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
};

const signUpWithEmail = async ({ email, password, fullName }) => {
    const emailExists = await User.findOne({ email });
    if (emailExists) {
        const error = new Error('Email already exists');
        error.status = 409;
        error.code = 'EMAIL_EXISTS';
        throw error;
    }

    const user = await User.create({
        email,
        passwordHash: password,
        fullName
    });

    const token = generateToken(user._id);

    return { user, token };
};

const signInWithEmail = async ({ email, password }) => {
    const user = await User.findOne({ email }).select('+passwordHash');

    if (!user || !(await user.comparePassword(password))) {
        const error = new Error('Invalid email or password');
        error.status = 401;
        error.code = 'INVALID_CREDENTIALS';
        throw error;
    }

    const token = generateToken(user._id);
    const hasChildren = await getOnboardingStatus(user._id);
    return { user, token, hasChildren };
};

const updateProfile = async (userId, updates) => {
    const user = await User.findByIdAndUpdate(userId, updates, {
        new: true,
        runValidators: true
    }).select('-passwordHash');

    if (!user) {
        const error = new Error('User not found');
        error.status = 404;
        error.code = 'USER_NOT_FOUND';
        throw error;
    }

    return user;
};

const getOnboardingStatus = async (userId) => {
    // Check if user has at least one child registered
    const Child = require('../models/Child');
    const childCount = await Child.countDocuments({ createdBy: userId });

    return {
        isComplete: childCount > 0,
        hasChildren: childCount > 0,
        step: childCount > 0 ? 'COMPLETED' : 'ADD_CHILD'
    };
};

module.exports = {
    generateToken,
    signUpWithEmail,
    signInWithEmail,
    updateProfile,
    getOnboardingStatus
};
