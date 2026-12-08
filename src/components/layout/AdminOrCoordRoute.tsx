import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useMenuPermissions } from "@/hooks/useMenuPermissions";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { Loader2 } from "lucide-react";

interface Props {
  children: ReactNode;
}

export function AdminOrCoordRoute({ children }: Props) {
  const { user, loading: authLoading } = useAuth();
  const { isAdminOrCoordinator, loading: roleLoading } = useUserRole();
  const { pathname } = useLocation();
  const { isMenuExplicitlyGranted, isLoading: permLoading } = useMenuPermissions();

  if (authLoading || roleLoading || (!isAdminOrCoordinator && permLoading)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Verificando permissões...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;
  if (!isAdminOrCoordinator && !isMenuExplicitlyGranted(pathname)) return <Navigate to="/" replace />;
  return <>{children}</>;
}