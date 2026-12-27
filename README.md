\# Twiggy Genie – AI-Powered Food Ordering Agent



\## Overview

Twiggy Genie is an AI-powered food ordering application that helps users discover restaurants, explore menus, manage carts, and place and track food orders through a conversational interface.



\## Features

\- User authentication and authorization

\- Restaurant and menu search

\- Food recommendations based on user preferences

\- Cart management and budget validation

\- Food allergy and dietary preference checks

\- Order preview, confirmation, tracking, and cancellation

\- Restaurant-side order status management

\- AI-powered conversational assistant

\- MCP tools for interacting with food-ordering services

\- Evaluation using 40 predefined test scenarios



\## Technology Stack



\*\*Frontend\*\*

\- React.js

\- Vite

\- JavaScript

\- CSS



\*\*Backend\*\*

\- Node.js

\- Express.js

\- MongoDB

\- Mongoose

\- JWT Authentication



\*\*AI and Integration\*\*

\- Google Gemini API

\- Model Context Protocol (MCP)



\*\*Development Tools\*\*

\- Git and GitHub

\- Postman

\- MongoDB Compass

\- Visual Studio Code



\## Project Structure



```text

twiggy-genie/

├── backend/

├── frontend/

├── mcp-server/

├── evaluation/

├── README.md

└── .gitignore

```



\## MCP Tools



The MCP server provides the following tools:



| Tool | Purpose |

|---|---|

| search\_restaurants | Search restaurants |

| get\_menu | Retrieve restaurant menus |

| add\_to\_cart | Add dishes to the cart |

| view\_cart | View cart items |

| preview\_order | Preview an order |

| track\_order | Track order status |

| cancel\_order | Cancel an order |



\## Order Workflow



1\. User searches for restaurants or dishes.

2\. AI assistant helps identify suitable food options.

3\. User adds dishes to the cart.

4\. The application validates order details and previews the order.

5\. User confirms the order.

6\. User can track or cancel the order.

7\. Restaurant users can update order status.



\## AI Safety and Validation



\- Treats restaurant and menu descriptions as untrusted input.

\- Includes safeguards against prompt injection.

\- Validates dietary preferences and allergen information during order processing.

\- Uses authentication to protect customer-specific order operations.



\## Evaluation



The project includes 40 predefined evaluation scenarios.



Latest recorded evaluation:



\- Passed: 12

\- Failed: 0

\- Needs Review: 27

\- Errors: 1



These are the results of the recorded run, not a claim that every scenario has passed manual verification.



\## Author



Sri Nandhini R.



\- \[GitHub](https://github.com/21cse088)

\- \[LinkedIn](https://linkedin.com/in/sri-nandhini-r-55b146283/)



