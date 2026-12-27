# 🍔 Twiggy Genie – AI-Powered Food Ordering Agent

Twiggy Genie is an AI-powered food ordering application that helps users discover restaurants, explore menus, manage carts, and place and track food orders through a conversational interface.

The application combines the MERN stack, Google Gemini AI, and Model Context Protocol (MCP) to provide an intelligent food-ordering experience.

## 🚀 Features

- **AI Food Assistant:** Conversational food recommendations using Google Gemini.
- **Restaurant Discovery:** Search restaurants based on location and cuisine.
- **Menu Exploration:** Browse dishes, prices, dietary information, and allergens.
- **Smart Cart Management:** Add, view, and manage cart items.
- **Order Management:** Preview, confirm, track, and cancel orders.
- **Dietary Preferences:** Support for vegetarian, non-vegetarian, and Jain preferences.
- **Allergy Awareness:** Consider customer allergen restrictions.
- **Budget Handling:** Validate orders against customer budgets.
- **Role-Based Authentication:** Customer, admin, and restaurant roles.
- **Restaurant Dashboard Workflow:** Manage order status transitions.
- **MCP Integration:** AI agent interacts with backend capabilities through MCP tools.
- **Security:** Authentication, authorization, and prompt-injection protection.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| AI Integration | Google Gemini |
| Agent Integration | Model Context Protocol (MCP) |
| Authentication | JWT |
| API Testing | Postman |
| Development Tools | VS Code, MongoDB Compass, Git |

## 🏗️ Architecture

The application follows a client-server architecture.

1. React frontend provides the conversational interface.
2. Express backend handles authentication and business logic.
3. MongoDB stores users, restaurants, dishes, carts, and orders.
4. Gemini processes user messages and generates responses.
5. MCP server exposes food-ordering tools to the AI agent.
6. The agent uses backend tools to perform supported operations.

## 🔧 Project Setup

### Prerequisites

- Node.js
- MongoDB
- Google Gemini API key
- npm

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd twiggy-genie
```

### 2. Install frontend dependencies

```bash
cd frontend
npm install
```

### 3. Install backend dependencies

Open another terminal:

```bash
cd backend
npm install
```

### 4. Configure environment variables

Create the required `.env` files in the backend, MCP server, and evaluation directories as appropriate.

Add your own credentials and configuration values. Never commit API keys, passwords, JWT secrets, or other sensitive information.

### 5. Start MongoDB

Make sure your local MongoDB service is running and the application database is configured.

### 6. Start the backend

```bash
cd backend
npm run dev
```

### 7. Start the MCP server

Open another terminal and start the MCP server using its configured npm script.

The MCP server runs on port `5001`.

### 8. Start the frontend

```bash
cd frontend
npm run dev
```

Open:

```text
http://localhost:5173
```

## 🔌 MCP Tools

The MCP server provides the following tools:

| Tool | Purpose |
|---|---|
| `search_restaurants` | Search restaurants |
| `get_menu` | Retrieve restaurant menus |
| `add_to_cart` | Add dishes to the cart |
| `view_cart` | View cart items |
| `preview_order` | Preview an order |
| `track_order` | Track an order |
| `cancel_order` | Cancel an order |

## 📦 Order Workflow

1. Customer searches for restaurants and dishes.
2. AI assistant recommends suitable options.
3. Customer adds dishes to the cart.
4. Customer previews the order.
5. Customer confirms the order.
6. Restaurant processes the order.
7. Customer tracks the order until delivery.

Order status transitions:

`Placed → Confirmed → Preparing → Out for Delivery → Delivered`

## 🧪 Evaluation

The project includes a 40-scenario evaluation suite covering conversational behaviour, ordering confirmation, dietary restrictions, allergy handling, budget checks, and prompt-injection resistance.

Latest recorded evaluation:

- Total scenarios: 40
- Passed: 12
- Failed: 0
- Needs Review: 27
- Errors: 1

The automated evaluator uses text-based checks for some behaviours. Dietary, allergy, budget, and security cases marked Needs Review require further verification against actual backend data and tool behaviour.

## 🔐 Security Considerations

- JWT-based authentication.
- Role-based access control.
- Customer-specific order access.
- Restaurant-specific order management.
- Allergy validation during order processing.
- Prompt-injection protection for untrusted restaurant and menu data.
- Environment variables for sensitive configuration.

## 👩‍💻 Author

**Sri Nandhini R.**

GitHub: https://github.com/21cse088

LinkedIn: https://linkedin.com/in/sri-nandhini-r-55b146283/

---

*Twiggy Genie – Making food ordering smarter with AI and MCP.*

