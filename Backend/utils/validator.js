const validate = (body) => {
  const { firstName, emailId, password, lastName, age } = body;

  if (!firstName || typeof firstName !== 'string' || firstName.trim().length < 3 || firstName.trim().length > 20) {
    throw new Error("First name is required and must be between 3 and 20 characters.");
  }

  if (lastName !== undefined && lastName !== null) {
    if (typeof lastName !== 'string' || lastName.trim().length < 3 || lastName.trim().length > 20) {
      throw new Error("Last name must be between 3 and 20 characters.");
    }
  }

  if (!emailId || typeof emailId !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailId)) {
    throw new Error("A valid email address (emailId) is required.");
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    throw new Error("Password is required and must be at least 6 characters long.");
  }

  if (age !== undefined && age !== null) {
    const ageNum = Number(age);
    if (isNaN(ageNum) || ageNum < 6 || ageNum > 80) {
      throw new Error("Age must be a number between 6 and 80.");
    }
  }
};

module.exports = validate;
