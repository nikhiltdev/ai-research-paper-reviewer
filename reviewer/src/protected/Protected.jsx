import { useDispatch, useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router";
import { getCurrentUser } from "../features/auth/state/auth.state.js";

function Protected({ children }) {
  const dispatch = useDispatch();
  const location = useLocation();
  const { user, hydrationStatus, hydrationError } = useSelector(
    (state) => state.auth,
  );

  if (hydrationStatus === "idle" || hydrationStatus === "loading") {
    return null;
  }

  if (hydrationStatus === "failed") {
    return (
      <div className="p-8 text-center" role="alert">
        <p>{hydrationError || "Your session could not be verified."}</p>
        <button
          type="button"
          className="mt-3 font-semibold text-teal-800 underline"
          onClick={() => dispatch(getCurrentUser())}
        >
          Retry
        </button>
      </div>
    );
  }

  if (hydrationStatus !== "authenticated" || !user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return children;
}

export default Protected;