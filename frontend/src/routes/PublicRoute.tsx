import { Navigate, Outlet } from "react-router-dom";
import { useAppSelector } from "../redux/hooks";

export default function PublicRoute() {
  const { isAuthenticated, isInitialized } = useAppSelector(
    (state) => state.auth
  );

  if (!isInitialized) {
    return <p role="status">Loading...</p>;
  }

  return isAuthenticated ? (
    <Navigate to="/home" replace />
  ) : (
    <Outlet />
  );
}