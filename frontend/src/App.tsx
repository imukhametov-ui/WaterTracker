import { useEffect, useRef } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import SharedLayout from "./layouts/SharedLayout";
import WelcomePage from "./pages/WelcomePage";
import SigninPage from "./pages/SigninPage";
import SignupPage from "./pages/SignupPage";
import HomePage from "./pages/HomePage";

import PrivateRoute from "./routes/PrivateRoute";
import PublicRoute from "./routes/PublicRoute";

import { useAppDispatch, useAppSelector } from "./redux/hooks";
import {
  fetchCurrentUser,
  clearAuth,
} from "./redux/auth/slice";

export default function App() {
  const dispatch = useAppDispatch();
  const isInitialized = useAppSelector(
    (state) => state.auth.isInitialized
  );

  const sessionCheckStarted = useRef(false);

  useEffect(() => {
    if (sessionCheckStarted.current) return;

    sessionCheckStarted.current = true;
    void dispatch(fetchCurrentUser());
  }, [dispatch]);
  useEffect(() => {
  function handleSessionExpired() {
    dispatch(clearAuth());
  }

  window.addEventListener(
    "watertracker:session-expired",
    handleSessionExpired
  );

  return () => {
    window.removeEventListener(
      "watertracker:session-expired",
      handleSessionExpired
    );
  };
}, [dispatch]);
  if (!isInitialized) {
    return <p role="status">Loading...</p>;
  }

  return (
    <Routes>
      <Route path="/" element={<SharedLayout />}>
        <Route index element={<Navigate to="/welcome" replace />} />

        <Route path="welcome" element={<WelcomePage />} />

        <Route element={<PublicRoute />}>
          <Route path="signin" element={<SigninPage />} />
          <Route path="signup" element={<SignupPage />} />
        </Route>

        <Route element={<PrivateRoute />}>
          <Route path="home" element={<HomePage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/welcome" replace />} />
    </Routes>
  );
}