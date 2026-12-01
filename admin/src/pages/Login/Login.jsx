import { useState } from "react";
import axios from "axios";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import "./Login.css";

const Login = ({ url, onLogin }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitLogin = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await axios.post(`${url}/api/admin/login`, {
        username,
        password,
      });

      if (!response.data.success) {
        toast.error(response.data.message || "Sign-in failed.");
        return;
      }

      onLogin(response.data.token);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not connect to the server."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="admin-login">
      <form className="admin-login-card" onSubmit={submitLogin}>
        <p className="admin-login-eyebrow">Plateful Admin</p>
        <h1>Sign in</h1>
        <p className="admin-login-description">
          Use your administrator credentials to manage the menu and orders.
        </p>
        <label htmlFor="admin-username">Username</label>
        <input
          id="admin-username"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
        />
        <label htmlFor="admin-password">Password</label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
};

Login.propTypes = {
  url: PropTypes.string.isRequired,
  onLogin: PropTypes.func.isRequired,
};

export default Login;
