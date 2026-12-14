import { useEffect, useState } from "react";

export function useAdmin() {
  const [admin, setAdmin] = useState({ id: "", name: "", role: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdmin = async () => {
      try {
        const res = await fetch("/api/admin/me", {
          credentials: "include",
        });
        const data = await res.json();
        if (data.success) {
          setAdmin(data.admin);
        }
      } catch (err) {
        console.error("Failed to fetch admin", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAdmin();
  }, []);

  return { admin, loading };
}