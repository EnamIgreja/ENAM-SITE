import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";

export const useAuth = (requireAuth = true, requireAdmin = true) => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isProfessor, setIsProfessor] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          setTimeout(() => {
            checkAdminRole(session.user.id);
          }, 0);
        } else {
          setIsAdmin(false);
          setIsProfessor(false);
          setLoading(false);
          // Não redirecionar aqui - deixar a página de Login fazer isso
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        checkAdminRole(session.user.id);
      } else {
        setLoading(false);
        if (requireAuth) {
          navigate("/login");
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate, requireAuth, requireAdmin]);

  const checkAdminRole = async (userId: string) => {
    try {
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .single();

      const adminStatus = data?.role === "admin";
      const professorStatus = data?.role === "professor";
      setIsAdmin(adminStatus);
      setIsProfessor(professorStatus);
      
      if (requireAuth && requireAdmin && !adminStatus) {
        await supabase.auth.signOut();
        navigate("/login");
      } else if (requireAuth && !requireAdmin && !adminStatus && !professorStatus) {
        await supabase.auth.signOut();
        navigate("/login");
      }
    } catch (error) {
      setIsAdmin(false);
      setIsProfessor(false);
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
      // Limpar estado local imediatamente
      setSession(null);
      setUser(null);
      setIsAdmin(false);
      setIsProfessor(false);
      // Navegar para login
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Erro ao fazer logout:", error);
    }
  };

  return { user, session, loading, isAdmin, isProfessor, signOut };
};
