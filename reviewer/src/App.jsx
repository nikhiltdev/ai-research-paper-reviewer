import { RouterProvider } from "react-router";
import appRouter from "./routes/app.routes.jsx";
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { getCurrentUser } from "./features/auth/state/auth.state.js";

export default function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(getCurrentUser());
  }, [dispatch]);

  return <RouterProvider router={appRouter} />;
}