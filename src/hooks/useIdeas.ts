import { useState, useEffect } from "react";
import { ID, Query, Permission, type Models } from "appwrite";
import { tablesDB } from "../lib/appwrite";

const databaseId = process.env.NEXT_PUBLIC_DATABASE_ID!;
const tableId = process.env.NEXT_PUBLIC_TABLE_ID!;
const queryLimit = 10;

interface Idea extends Models.Row {
  title: string;
  description: string;
  userId: string;
}

export function useIdeas() {
  const [current, setCurrent] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch the 10 most recent ideas from the database
  const fetch = async (): Promise<void> => {
    try {
      const response = await tablesDB.listRows<Idea>({
        databaseId,
        tableId,
        queries: [Query.orderDesc("$createdAt"), Query.limit(queryLimit)],
      });
      setCurrent(response.rows);
    } catch (error) {
      console.error("Error fetching ideas:", error);
    } finally {
      setLoading(false);
    }
  };

  // Add new idea to the database
  const add = async (
    idea: Omit<Idea, keyof Models.Row>
  ): Promise<void> => {
    try {
      const response = await tablesDB.createRow<Idea>({
        databaseId,
        tableId,
        rowId: ID.unique(),
        data: idea,
        permissions: [
          Permission.read("any"),
          Permission.update(`user:${idea.userId}`),
          Permission.delete(`user:${idea.userId}`),
        ],
      });
      setCurrent((prev) => [response, ...prev].slice(0, queryLimit));
    } catch (error) {
      console.error("Error adding idea:", error);
    }
  };

  const remove = async (id: string): Promise<void> => {
    try {
      await tablesDB.deleteRow({ databaseId, tableId, rowId: id });
      await fetch(); // Refetch ideas to ensure we have 10 items
    } catch (error) {
      console.error("Error removing idea:", error);
    }
  };

  useEffect(() => {
    fetch();
  }, []);

  return {
    current,
    loading,
    add,
    fetch,
    remove,
  };
}
