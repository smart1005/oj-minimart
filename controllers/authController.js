const axios = require("axios");
const { getAuth } = require("firebase-admin/auth");
const { db } = require("../config/firebase");

const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY;
if (!FIREBASE_API_KEY) {
  throw new Error("FIREBASE_API_KEY is required for auth controller");
}

const signInWithEmailAndPassword = async (email, password) => {
  const response = await axios.post(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
    {
      email,
      password,
      returnSecureToken: true,
    },
    {
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  return response.data;
};

const register = async (req, res) => {
  try {
    const { name, email, password, phone, address } = req.body;

    const userRecord = await getAuth().createUser({
      email,
      password,
      displayName: name,
    });

    await db.collection("users").doc(userRecord.uid).set({
      name,
      email,
      phone,
      address,
      role: "customer",
      createdAt: new Date(),
    });

    const authResult = await signInWithEmailAndPassword(email, password);

    res.status(201).json({
      message: "Account created successfully",
      token: authResult.idToken,
      refreshToken: authResult.refreshToken,
      user: {
        id: userRecord.uid,
        name,
        email,
        role: "customer",
      },
    });
  } catch (error) {
    const message =
      error.response?.data?.error?.message ||
      error.message ||
      "Error creating account";
    res.status(500).json({
      message: "Error creating account",
      error: message,
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const authResult = await signInWithEmailAndPassword(email, password);
    const userDoc = await db.collection("users").doc(authResult.localId).get();

    if (!userDoc.exists) {
      return res.status(404).json({
        message: "User record not found",
      });
    }

    const userData = userDoc.data();

    res.status(200).json({
      message: "Login successful",
      token: authResult.idToken,
      refreshToken: authResult.refreshToken,
      user: {
        id: authResult.localId,
        name: userData.name,
        email: authResult.email,
        role: userData.role,
      },
    });
  } catch (error) {
    const message =
      error.response?.data?.error?.message ||
      error.message ||
      "Error logging in";
    res.status(500).json({
      message: "Error logging in",
      error: message,
    });
  }
};

const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    const authResult = await signInWithEmailAndPassword(email, password);
    const userDoc = await db.collection("users").doc(authResult.localId).get();

    if (!userDoc.exists) {
      return res.status(404).json({
        message: "User record not found",
      });
    }

    const userData = userDoc.data();

    if (userData.role !== "admin" && userData.role !== "superadmin") {
      return res.status(403).json({
        message: "Access denied. Admins only.",
      });
    }

    res.status(200).json({
      message: "Admin login successful",
      token: authResult.idToken,
      refreshToken: authResult.refreshToken,
      user: {
        id: authResult.localId,
        name: userData.name,
        email: authResult.email,
        role: userData.role,
      },
    });
  } catch (error) {
    const message =
      error.response?.data?.error?.message ||
      error.message ||
      "Error logging in";
    res.status(500).json({
      message: "Error logging in",
      error: message,
    });
  }
};

const refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ message: "refreshToken is required" });
    }

    const response = await axios.post(
      `https://securetoken.googleapis.com/v1/token?key=${FIREBASE_API_KEY}`,
      new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      }),
      { headers: { "Content-Type": "application/x-www-form-urlencoded" } },
    );

    res.status(200).json({
      token: response.data.id_token,
      refreshToken: response.data.refresh_token,
    });
  } catch (error) {
    const message =
      error.response?.data?.error?.message ||
      error.message ||
      "Error refreshing token";
    res.status(401).json({ message: "Error refreshing token", error: message });
  }
};

// POST /api/auth/change-password  { currentPassword, newPassword } — logged-in user
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Both passwords are required" });
    }
    if (String(newPassword).length < 6) {
      return res
        .status(400)
        .json({ message: "New password must be at least 6 characters" });
    }
    if (newPassword === currentPassword) {
      return res
        .status(400)
        .json({
          message: "New password must be different from the current one",
        });
    }

    // Prove they know the current password before changing it
    try {
      await signInWithEmailAndPassword(req.user.email, currentPassword);
    } catch (e) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    await getAuth().updateUser(req.user.uid, { password: newPassword });

    res.status(200).json({ message: "Password changed successfully" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error changing password", error: error.message });
  }
};

module.exports = {
  changePassword,
  register,
  login,
  adminLogin,
  refreshToken,
};
