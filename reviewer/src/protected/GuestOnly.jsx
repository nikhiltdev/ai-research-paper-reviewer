import { useSelector } from "react-redux";
import { Navigate } from "react-router";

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

export default GuestOnly;
