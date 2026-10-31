import { Navigate } from "react-router-dom";
import { PropsWithChildren } from "react";
import { useAppContext } from "../context/AppContext";
import Loader from "./Loader";

export function ProtectedRoute({ children }: PropsWithChildren) {
  const { isBootstrapping, user } = useAppContext();

  if (isBootstrapping) {
    return <Loader label="Restoring your workspace..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

export function AdminRoute({ children }: PropsWithChildren) {
  const { isBootstrapping, user } = useAppContext();

  if (isBootstrapping) {
    return <Loader label="Loading admin workspace..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "Admin") {
    return <Navigate to="/account" replace />;
  }

  return <>{children}</>;
}
