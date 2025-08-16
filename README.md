# Chat Microservices App

This is a real-time chat application built with a microservices architecture. It features user authentication, multiple chat rooms, and a scalable deployment setup using Docker and Kubernetes.

## Tech Stack

### Frontend

*   **React:** A JavaScript library for building user interfaces.
*   **Tailwind CSS:** A utility-first CSS framework for rapid UI development.
*   **Vite:** A fast build tool and development server for modern web projects.

### Backend

*   **Node.js:** A JavaScript runtime for building server-side applications.
*   **Express.js:** A minimal and flexible Node.js web application framework.
*   **Socket.IO:** A library for real-time, bidirectional, and event-based communication.

### Database

*   **MongoDB:** A NoSQL database for storing application data.
*   **Redis:** An in-memory data store used for the Socket.IO adapter to enable real-time communication across multiple instances.

### Gateway

*   **Nginx:** A high-performance web server and reverse proxy.

### Deployment

*   **Docker:** A platform for developing, shipping, and running applications in containers.
*   **Kubernetes:** An open-source system for automating the deployment, scaling, and management of containerized applications.
*   **Minikube:** A tool for running a single-node Kubernetes cluster locally.

## How to Deploy

### Prerequisites

*   [Docker](https://docs.docker.com/get-docker/)
*   [Minikube](https://minikube.sigs.k8s.io/docs/start/)
*   [kubectl](https://kubernetes.io/docs/tasks/tools/install-kubectl/)

### Steps

1.  **Clone the repository:**

    ```bash
    git clone <repository-url>
    cd chat-microservices-app
    ```

2.  **Run the deployment script:**

    ```bash
    ./deploy.sh
    ```

3.  **Open a new terminal and run `minikube tunnel`:**

    ```bash
    minikube tunnel
    ```

    This command must remain running to expose the application.

4.  **Add the following entry to your `/etc/hosts` file:**

    The `deploy.sh` script will output the correct IP address to use. For example:

    ```
    INGRESS_IP=192.168.49.2
    Then, add '192.168.49.2 chat.local' to your /etc/hosts file.
    ```

5.  **Access the application:**

    Open your browser and go to `http://chat.local`.

## Features

*   **Real-time Chat:** Send and receive messages instantly.
*   **Multiple Chat Rooms:** Join different chat rooms to talk about different topics.
*   **User Authentication:** Sign up and log in to your account.
*   **Message History:** View the message history for each chat room.
*   **Microservices Architecture:** The application is split into multiple independent services, making it more scalable and maintainable.
*   **Containerized Deployment:** The application is deployed using Docker and Kubernetes, which allows for easy scaling and management.