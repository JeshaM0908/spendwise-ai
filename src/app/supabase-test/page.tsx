
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function SupabaseTest() {
  const [status, setStatus] = useState("Checking connection...");

  useEffect(() => {
    async function testConnection() {
      const supabase = createClient();

      const { data, error } = await supabase.auth.getSession();

      if (error) {
        setStatus("Connection failed: " + error.message);
      } else {
        setStatus(
          data.session
            ? "Connected! User session found."
            : "Connected successfully! No user logged in yet."
        );
      }
    }

    testConnection();
  }, []);

  return (
    <main className="min-h-screen bg-[#FAF9FF] flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-lg p-10 text-center max-w-md w-full">
        <h1 className="text-2xl font-bold text-[#292044] mb-4">
          Supabase Connection Test
        </h1>

        <p className="text-[#6D3CC8] font-semibold">{status}</p>
      </div>
    </main>
  );
}
