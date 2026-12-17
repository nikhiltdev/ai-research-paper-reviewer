import { createBrowserRouter, Navigate } from "react-router";
import { useSelector } from "react-redux";
import DashboardLayout from "../features/home/layouts/DashboardLayout.jsx";
import Documents from "../features/home/pages/Documents.jsx";
import DocumentDetails from "../features/home/pages/DocumentDetails.jsx";
import Home from "../features/home/pages/Home.jsx";
import Profile from "../features/home/pages/Profile.jsx";
import Reviews from "../features/home/pages/Reviews.jsx";
import Login from "../features/auth/pages/Login.jsx";
import Register from "../features/auth/pages/Register.jsx";
import Protected from "../protected/Protected.jsx";
import NotFound from "./NotFound.jsx";

function GuestOnly({ children }) {
  const hydrationStatus = useSelector((state) => state.auth.hydrationStatus);

  if (hydrationStatus === "idle" || hydrationStatus === "loading") {
    return null;
  }

  if (hydrationStatus === "authenticated") {
    return <Navigate to="/home" replace />;
  }

  return children;
}

const appRouter = createBrowserRouter([
  {
    path: "/",
    element: <DashboardLayout />,
    children: [
      {
        index: true,
        element: <Navigate to="/home" replace />,
      },
      {
        path: "home",
        element: <Protected><Home /></Protected>,
      },
      {
        path: "documents",
        element: <Protected><Documents /></Protected>,
      },
      {
        path: "documents/:documentId",
        element: <Protected><DocumentDetails /></Protected>,
      },
      {
        path: "reviews",
        element:<Protected><Reviews /></Protected>,
      },
      {
        path: "profile",
        element: <Protected><Profile /></Protected>,
      },
    ],
  },
  {
    path: "/login",
    element: (
      <GuestOnly>
        <Login />
      </GuestOnly>
    ),
  },
  {
    path: "/register",
    element: (
      <GuestOnly>
        <Register />
      </GuestOnly>
    ),
  },
  { path: "*", element: <NotFound /> },
]);

export default appRouter;