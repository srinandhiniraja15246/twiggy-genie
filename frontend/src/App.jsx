
import { useState, useRef, useEffect } from "react";
import axios from "axios";
import ReactMarkdown from "react-markdown";
import "./App.css";
const API = "https://twiggy-genie-1-ntwv.onrender.com/api";

function App() {
  const [page, setPage] = useState(
    localStorage.getItem("twiggy_token") ? "chat" : "login"
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [token, setToken] = useState(
    localStorage.getItem("twiggy_token") || ""
  );

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("twiggy_user") || "null");
    } catch {
      return null;
    }
  });

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Voice input states
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  // Text-to-speech state
  const [speakingIndex, setSpeakingIndex] = useState(null);

  // Checkout states
  const [orderPreview, setOrderPreview] = useState(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState("");

  const authHeaders = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  // VOICE INPUT
  const handleVoiceInput = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "Voice input is not supported in this browser. Please use Google Chrome or Microsoft Edge."
      );
      return;
    }

    setError("");

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;

      setMessage((previous) =>
        previous.trim()
          ? `${previous.trim()} ${transcript}`
          : transcript
      );
    };

    recognition.onerror = (event) => {
      setIsListening(false);

      if (event.error === "not-allowed") {
        setError(
          "Microphone permission denied. Please allow microphone access in your browser."
        );
      } else if (event.error !== "no-speech") {
        setError("Voice recognition failed. Please try again.");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setError("Unable to start the microphone. Please try again.");
    }
  };

  // TEXT TO SPEECH
  const handleSpeak = (text, index) => {
    if (!("speechSynthesis" in window)) {
      setError(
        "Text-to-speech is not supported in this browser."
      );
      return;
    }

    window.speechSynthesis.cancel();
    setSpeakingIndex(null);

    const speech = new SpeechSynthesisUtterance(text);

    speech.lang = "en-IN";
    speech.rate = 1;
    speech.pitch = 1;

    speech.onstart = () => {
      setSpeakingIndex(index);
    };

    speech.onend = () => {
      setSpeakingIndex(null);
    };

    speech.onerror = () => {
      setSpeakingIndex(null);
      setError("Unable to play the spoken response.");
    };

    window.speechSynthesis.speak(speech);
  };

  // STOP TEXT TO SPEECH
  const handleStopSpeaking = () => {
    window.speechSynthesis.cancel();
    setSpeakingIndex(null);
  };

  // CLEANUP VOICE FEATURES
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // REGISTER
  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await axios.post(`${API}/auth/register`, {
        name,
        email,
        password,
      });

      alert(
        response.data.message ||
          "Registration successful! Please log in."
      );

      setPage("login");
      setPassword("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // LOGIN
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await axios.post(`${API}/auth/login`, {
        email,
        password,
      });

      const data = response.data;

      localStorage.setItem("twiggy_token", data.token);
      localStorage.setItem(
        "twiggy_user",
        JSON.stringify(data.user)
      );

      setToken(data.token);
      setUser(data.user);
      setPage("chat");

      setMessages([
        {
          role: "assistant",
          text: `Hello ${data.user.name}! Welcome to Twiggy Genie. What would you like to eat today?`,
        },
      ]);
    } catch (err) {
      setError(
        err.response?.data?.message || "Login failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // SEND MESSAGE TO AI WITH CONVERSATION HISTORY
  const handleSend = async (e) => {
    e.preventDefault();

    if (!message.trim() || loading) return;

    const userMessage = message.trim();

    handleStopSpeaking();

    // Include previous conversation and current message
    const conversationHistory = [
      ...messages,
      {
        role: "user",
        text: userMessage,
      },
    ]
      .filter((item) =>
        ["user", "assistant"].includes(item.role)
      )
      .slice(-20)
      .map((item) => ({
        role: item.role,
        text: item.text,
      }));

    setMessages(conversationHistory);

    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await axios.post(
        `${API}/ai/chat`,
        {
          message: userMessage,
          history: conversationHistory,
        },
        authHeaders
      );

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: response.data.reply,
        },
      ]);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to get an AI response. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // PREVIEW ORDER
  const handlePreviewOrder = async () => {
    setCheckoutLoading(true);
    setCheckoutMessage("");
    setError("");
    setOrderPreview(null);

    try {
      const response = await axios.post(
        `${API}/orders/preview`,
        {},
        authHeaders
      );

      const preview =
        response.data.order ||
        response.data.data ||
        response.data;

      if (!preview.orderId || !preview.confirmationId) {
        throw new Error(
          "The server did not return the required confirmation details."
        );
      }

      setOrderPreview(preview);

      setCheckoutMessage(
        "Order preview created. Review the details before confirming."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to preview your order."
      );
    } finally {
      setCheckoutLoading(false);
    }
  };

  // CONFIRM AND PLACE ORDER
  const handleConfirmOrder = async () => {
    if (!orderPreview?.orderId || !orderPreview?.confirmationId) {
      setError("Please preview your order again.");
      return;
    }

    const accepted = window.confirm(
      "Are you sure you want to place this order?"
    );

    if (!accepted) return;

    setCheckoutLoading(true);
    setError("");
    setCheckoutMessage("");

    try {
      const response = await axios.post(
        `${API}/orders/confirm`,
        {
          orderId: orderPreview.orderId,
          confirmationId: orderPreview.confirmationId,
        },
        authHeaders
      );

      setCheckoutMessage(
        response.data.message || "Your order was placed successfully!"
      );

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Your order has been successfully placed! Thank you for ordering with Twiggy Genie.",
        },
      ]);

      setOrderPreview(null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Order confirmation failed. Please check your order and try again."
      );
    } finally {
      setCheckoutLoading(false);
    }
  };

  // LOGOUT
  const handleLogout = () => {
    handleStopSpeaking();

    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    localStorage.removeItem("twiggy_token");
    localStorage.removeItem("twiggy_user");

    setToken("");
    setUser(null);
    setMessages([]);
    setOrderPreview(null);
    setPage("login");
    setPassword("");
    setError("");
    setCheckoutMessage("");
    setIsListening(false);
    setSpeakingIndex(null);
  };

  // CHAT PAGE
  if (token && page === "chat") {
    const previewItems = orderPreview?.items || [];

    return (
      <div className="app-container">
        <header className="navbar">
          <h2>🍔 Twiggy Genie</h2>

          <div className="nav-user">
            <span>{user?.name || "Customer"}</span>

            <button
              onClick={handleLogout}
              className="logout-btn"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="chat-container">
          <div className="chat-heading">
            <h1>Your AI Food Assistant</h1>
            <p>
              Discover restaurants, explore menus and order food!
            </p>
          </div>

          <div className="chat-messages">
            {messages.map((item, index) => (
              <div
                key={index}
                className={`message ${item.role}`}
              >
                <div className="message-label">
                  {item.role === "user"
                    ? "You"
                    : "Twiggy Genie"}
                </div>

                <div className="message-content">
                  <ReactMarkdown>{item.text}</ReactMarkdown>

                  {item.role === "assistant" && (
                    <div className="speech-controls">
                      <button
                        type="button"
                        onClick={() =>
                          handleSpeak(item.text, index)
                        }
                      >
                        🔊 Listen
                      </button>

                      {speakingIndex === index && (
                        <button
                          type="button"
                          onClick={handleStopSpeaking}
                        >
                          ⏹ Stop
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="message assistant">
                <div className="message-label">
                  Twiggy Genie
                </div>

                <div className="message-content">
                  Thinking... Please wait.
                </div>
              </div>
            )}
          </div>

          {error && (
            <p className="error-message">{error}</p>
          )}

          {checkoutMessage && (
            <p className="checkout-message">
              {checkoutMessage}
            </p>
          )}

          <form className="chat-form" onSubmit={handleSend}>
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask Genie to find delicious food..."
              disabled={loading || checkoutLoading}
            />

            <button
              type="button"
              className="mic-btn"
              onClick={handleVoiceInput}
              disabled={loading || checkoutLoading}
              title="Speak your message"
            >
              {isListening ? "⏹️ Stop" : "🎤 Speak"}
            </button>

            <button
              type="submit"
              disabled={
                loading || checkoutLoading || !message.trim()
              }
            >
              Send
            </button>
          </form>

          <p className="chat-hint">
            {isListening
              ? "Listening... Speak now."
              : "Type or tap 🎤 Speak to tell Genie what you want."}
          </p>

          {/* CHECKOUT SECTION */}
          <section className="checkout-section">
            <h2>🛒 Order Checkout</h2>

            {!orderPreview && (
              <>
                <p>
                  Ready to order? Preview your cart before placing
                  your order.
                </p>

                <button
                  className="preview-btn"
                  onClick={handlePreviewOrder}
                  disabled={checkoutLoading}
                >
                  {checkoutLoading
                    ? "Loading..."
                    : "Preview My Order"}
                </button>
              </>
            )}

            {orderPreview && (
              <div className="order-preview">
                <h3>Review Your Order</h3>

                <p>
                  <strong>Restaurant:</strong>{" "}
                  {orderPreview.restaurantName ||
                    (typeof orderPreview.restaurant === "string"
                      ? orderPreview.restaurant
                      : orderPreview.restaurant?.name) ||
                    "Restaurant"}
                </p>

                <h4>Items</h4>

                {previewItems.map((item, index) => (
                  <div className="checkout-item" key={index}>
                    <span>
                      {item.dishName ||
                        item.dish?.name ||
                        item.dish ||
                        "Dish"}{" "}
                      × {item.quantity}
                    </span>

                    <span>
                      ₹
                      {(
                        Number(item.price || 0) *
                        Number(item.quantity || 1)
                      ).toFixed(2)}
                    </span>
                  </div>
                ))}

                <div className="checkout-total">
                  <strong>Total Amount</strong>
                  <strong>
                    ₹
                    {Number(
                      orderPreview.totalAmount || 0
                    ).toFixed(2)}
                  </strong>
                </div>

                <p className="confirmation-note">
                  Please check your order details before confirming.
                </p>

                <button
                  className="confirm-order-btn"
                  onClick={handleConfirmOrder}
                  disabled={checkoutLoading}
                >
                  {checkoutLoading
                    ? "Processing..."
                    : "Confirm & Place Order"}
                </button>

                <button
                  className="cancel-preview-btn"
                  onClick={() => {
                    setOrderPreview(null);
                    setCheckoutMessage("");
                  }}
                  disabled={checkoutLoading}
                >
                  Cancel Preview
                </button>
              </div>
            )}
          </section>
        </main>
      </div>
    );
  }

  // LOGIN / REGISTER PAGE
  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="brand">
          <div className="brand-icon">🍔</div>
          <h1>Twiggy Genie</h1>
          <p>Your intelligent AI food ordering assistant</p>
        </div>

        <h2>
          {page === "login"
            ? "Welcome Back!"
            : "Create Account"}
        </h2>

        <form
          onSubmit={
            page === "login"
              ? handleLogin
              : handleRegister
          }
        >
          {page === "register" && (
            <input
              type="text"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}

          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password (minimum 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />

          {error && (
            <p className="error-message">{error}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : page === "login"
              ? "Login"
              : "Create Account"}
          </button>
        </form>

        <p className="switch-page">
          {page === "login"
            ? "Don't have an account?"
            : "Already have an account?"}

          <button
            type="button"
            onClick={() => {
              setError("");
              setPage(
                page === "login" ? "register" : "login"
              );
            }}
          >
            {page === "login" ? "Register" : "Login"}
          </button>
        </p>
      </div>
    </div>
  );
}

export default App;
