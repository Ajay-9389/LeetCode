
const validator = require("validator");

const validate = (data) => {

    const mandatoryfield = ['firstName', 'emailId', 'password'];

    const IsAllowed = mandatoryfield.every((K) =>
        Object.keys(data).includes(K)
    );

    if (!IsAllowed) {
        throw new Error("Some fields are missing");
    }

    if (!validator.isEmail(data.emailId)) {
        throw new Error("Invalid email");
    }

    if (!validator.isStrongPassword(data.password)) {
        throw new Error("Weak password");
    }
};

module.exports = validate;
