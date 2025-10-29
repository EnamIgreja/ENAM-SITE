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
          if (requireAuth) {
            navigate("/login", { replace: true });
          }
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
          navigate("/login", { replace: true });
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
    // Limpar estados locais primeiro
    setSession(null);
    setUser(null);
    setIsAdmin(false);
    setIsProfessor(false);
    
    // Fazer logout no Supabase
    await supabase.auth.signOut();
    
    // Limpar localStorage completamente para evitar cache no Lovable
    const keysToRemove = Object.keys(localStorage).filter(key => 
      key.startsWith('supabase') || key.includes('auth')
    );
    keysToRemove.forEach(key => localStorage.removeItem(key));
    
    // Pequeno delay para garantir que tudo foi limpo
    setTimeout(() => {
      navigate("/login", { replace: true });
    }, 100);
  };

  return { user, session, loading, isAdmin, isProfessor, signOut };
};
