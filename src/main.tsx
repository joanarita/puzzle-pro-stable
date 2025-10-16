import React from "react";
import ReactDOM from "react-dom/client";
import { AuthProvider } from "@/hooks/useAuth";
import { Toaster } from "@/ui/toaster";
import "@/index.css";
import AppBootstrap from "@/App.bootstrap";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthProvider>
      <AppBootstrap />
      <Toaster />
    </AuthProvider>
  </React.StrictMode>
);
