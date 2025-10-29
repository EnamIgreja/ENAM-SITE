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
    let isSubscribed = true;
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!isSubscribed) return;
        
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          setTimeout(() => {
            if (isSubscribed) {
              checkAdminRole(session.user.id);
            }
          }, 0);
        } else {
          setIsAdmin(false);
          setIsProfessor(false);
          setLoading(false);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!isSubscribed) return;
      
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        checkAdminRole(session.user.id);
      } else {
        setLoading(false);
        if (requireAuth && isSubscribed) {
          navigate("/login", { replace: true });
        }
      }
    });

    return () => {
      isSubscribed = false;
      subscription.unsubscribe();
    };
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
        navigate("/login", { replace: true });
      } else if (requireAuth && !requireAdmin && !adminStatus && !professorStatus) {
        await supabase.auth.signOut();
        navigate("/login", { replace: true });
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
      // Limpar estado local primeiro
      setSession(null);
      setUser(null);
      setIsAdmin(false);
      setIsProfessor(false);
      
      // Fazer logout no Supabase
      await supabase.auth.signOut();
      
      // Navegar para login
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Erro ao fazer logout:", error);
      // Mesmo com erro, navegar para login
      navigate("/login", { replace: true });
    }
  };

  return { user, session, loading, isAdmin, isProfessor, signOut };
};
