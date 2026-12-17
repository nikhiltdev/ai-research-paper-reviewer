import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Outlet, useLocation, useNavigate } from "react-router";
import {
  logout,
  logoutUser,
} from "../../auth/state/auth.state.js";
import {
  getUserDocuments,
  resetDocumentState,
} from "../state/document.state.js";
import {
  getDocumentReview,
  resetReviewsState,
} from "../state/reviews.state.js";
import DashboardHeader from "../components/DashboardHeader.jsx";
import Sidebar from "../components/Sidebar.jsx";

const pageTitles = {
  "/home": "Research dashboard",
  "/documents": "My documents",
  "/reviews": "AI reviews",
  "/profile": "Profile",
};

export default function DashboardLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = useSelector((state) => state.auth.user);
  const hydrationStatus = useSelector(
    (state) => state.auth.hydrationStatus,
  );
  const logoutStatus = useSelector((state) => state.auth.logoutStatus);
  const logoutError = useSelector((state) => state.auth.logoutError);
  const listStatus = useSelector((state) => state.documents.listStatus);
  const listErrorStatus = useSelector(
    (state) => state.documents.listErrorStatus,
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const initialLoadStartedRef = useRef(false);

  const refreshDocuments = useCallback(async () => {
    const action = await dispatch(getUserDocuments());

    if (getUserDocuments.fulfilled.match(action)) {
      action.payload.forEach((document) => {
        dispatch(getDocumentReview(document._id));
      });
    }

    return action;
  }, [dispatch]);

  useEffect(() => {
    if (
      hydrationStatus === "authenticated" &&
      listStatus === "idle" &&
      !initialLoadStartedRef.current
    ) {
      initialLoadStartedRef.current = true;
      refreshDocuments();
    }
  }, [hydrationStatus, listStatus, refreshDocuments]);

  useEffect(() => {
    if (listErrorStatus === 401) {
      dispatch(logout());
      dispatch(resetDocumentState());
      dispatch(resetReviewsState());
      navigate("/login", { replace: true });
    }
  }, [dispatch, listErrorStatus, navigate]);

  async function handleLogout() {
    const action = await dispatch(logoutUser());
    if (logoutUser.rejected.match(action)) return;

    dispatch(logout());
    dispatch(resetDocumentState());
    dispatch(resetReviewsState());
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        onLogout={handleLogout}
        isLoggingOut={logoutStatus === "loading"}
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
      />

      <div className="min-h-screen md:pl-64">
        <DashboardHeader
          user={user}
          title={pageTitles[pathname] || "Research workspace"}
          onMenuClick={() => setMobileSidebarOpen(true)}
        />
        {logoutError && (
          <p className="mx-4 mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 md:mx-8" role="alert">
            {logoutError}
          </p>
        )}
        <Outlet context={{ refreshDocuments }} />
      </div>
    </div>
  );
}
