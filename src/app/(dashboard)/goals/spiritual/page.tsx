"use client";

import React, { useState, useEffect, useCallback } from "react";
import { GoalsNav } from "@/components/goals/goals-nav";
import {
  BookOpen,
  Flame,
  Sparkles,
  Plus,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import {
  BIBLE_OLD_TESTAMENT_BOOKS,
  BIBLE_NEW_TESTAMENT_BOOKS,
  TOTAL_BIBLE_CHAPTERS,
  TOTAL_PRAYER_HOURS,
  TOTAL_BOOKS_TARGET,
  calculateBibleForecast,
} from "@/lib/goals/engine/domain-calculators";

interface ReadingBook {
  id: string;
  book_title: string;
  author: string | null;
  total_pages: number;
  pages_read: number;
  status: string;
}

export default function SpiritualTrackerPage() {
  const [bibleProgress, setBibleProgress] = useState<Record<string, number>>({});
  const [books, setBooks] = useState<ReadingBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [testament, setTestament] = useState<"OT" | "NT">("OT");

  // Book form
  const [newBookTitle, setNewBookTitle] = useState("");
  const [newBookPages, setNewBookPages] = useState("250");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, rRes] = await Promise.all([
        fetch("/api/goals/domain?entity=bible_progress"),
        fetch("/api/goals/domain?entity=reading_logs"),
      ]);
      if (bRes.ok) {
        const bData = await bRes.json();
        const map: Record<string, number> = {};
        for (const item of bData.items || []) {
          map[item.book_name] = item.chapters_read;
        }
        setBibleProgress(map);
      }
      if (rRes.ok) {
        const rData = await rRes.json();
        setBooks(rData.items || []);
      }
    } catch (e) {
      console.warn("Error loading spiritual data:", e);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUpdateBibleBook = async (
    bookName: string,
    totalChapters: number,
    newRead: number
  ) => {
    const clamped = Math.min(totalChapters, Math.max(0, newRead));
    setBibleProgress((prev) => ({ ...prev, [bookName]: clamped }));

    await fetch("/api/goals/domain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "bible_progress",
        payload: {
          book_name: bookName,
          chapters_read: clamped,
          total_chapters: totalChapters,
          last_read_date: new Date().toISOString().split("T")[0],
        },
      }),
    });
  };

  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBookTitle.trim()) return;
    const res = await fetch("/api/goals/domain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "reading_logs",
        payload: {
          book_title: newBookTitle.trim(),
          total_pages: parseInt(newBookPages, 10) || 250,
          pages_read: 0,
          status: "reading",
        },
      }),
    });
    if (res.ok) {
      setNewBookTitle("");
      loadData();
    }
  };

  const handleLogPages = async (book: ReadingBook, addPages: number) => {
    const updatedPages = Math.min(book.total_pages, book.pages_read + addPages);
    const isCompleted = updatedPages >= book.total_pages;

    setBooks((prev) =>
      prev.map((b) =>
        b.id === book.id
          ? {
              ...b,
              pages_read: updatedPages,
              status: isCompleted ? "completed" : "reading",
            }
          : b
      )
    );

    await fetch("/api/goals/domain", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "reading_logs",
        id: book.id,
        updates: {
          pages_read: updatedPages,
          status: isCompleted ? "completed" : "reading",
        },
      }),
    });
  };

  const totalChaptersRead = Object.values(bibleProgress).reduce((a, b) => a + b, 0);
  const forecast = calculateBibleForecast(totalChaptersRead, 4, "2027-01-01");
  const booksCompleted = books.filter((b) => b.status === "completed").length;

  const displayedBooks =
    testament === "OT" ? BIBLE_OLD_TESTAMENT_BOOKS : BIBLE_NEW_TESTAMENT_BOOKS;

  return (
    <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">
          Spiritual & Growth Tracker
        </h1>
        <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
          1,189 Bible Chapters (4/day, finish Oct 25) • 365 Prayer Hours (05:00–06:00) • 4 Books
        </p>
      </div>

      <GoalsNav />

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl border border-blue-500/20 bg-blue-500/5 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-blue-400 uppercase">
            <span>Bible Reading (1,189 Ch)</span>
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {forecast.chaptersRead} / {TOTAL_BIBLE_CHAPTERS}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {forecast.percentComplete}% • Forecast finish: {forecast.projectedFinishDate}
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-violet-500/20 bg-violet-500/5 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-violet-400 uppercase">
            <span>Daily Prayer Target</span>
            <Flame className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-foreground">
            1 hr / day ({TOTAL_PRAYER_HOURS} hrs/yr)
          </div>
          <p className="text-[11px] text-muted-foreground">
            05:00 – 06:00 WAT daily covenant block
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-amber-400 uppercase">
            <span>4 Books Goal (20 pages/day)</span>
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {booksCompleted} / {TOTAL_BOOKS_TARGET} Books
          </div>
          <p className="text-[11px] text-muted-foreground">
            12:30 – 13:30 study block
          </p>
        </div>
      </div>

      {/* Bible Book Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-foreground">
            Interactive Bible Progress (66 Books)
          </h3>
          <div className="flex gap-1.5">
            <button
              onClick={() => setTestament("OT")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                testament === "OT"
                  ? "bg-blue-600 text-white"
                  : "border border-border bg-card text-muted-foreground"
              }`}
            >
              Old Testament (39)
            </button>
            <button
              onClick={() => setTestament("NT")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                testament === "NT"
                  ? "bg-blue-600 text-white"
                  : "border border-border bg-card text-muted-foreground"
              }`}
            >
              New Testament (27)
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-8 flex justify-center text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {displayedBooks.map((book) => {
              const read = bibleProgress[book.name] || 0;
              const isDone = read >= book.chapters;
              return (
                <div
                  key={book.name}
                  className={`p-3 rounded-xl border transition space-y-2 ${
                    isDone
                      ? "border-emerald-500/30 bg-emerald-500/10"
                      : "border-border bg-card/60"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground truncate">
                      {book.name}
                    </span>
                    {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </div>
                  <div className="text-[11px] font-mono text-muted-foreground">
                    {read} / {book.chapters} ch
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() =>
                        handleUpdateBibleBook(book.name, book.chapters, read + 4)
                      }
                      disabled={isDone}
                      className="flex-1 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 disabled:opacity-40 text-blue-300 text-[10px] font-bold"
                    >
                      +4 Ch
                    </button>
                    <button
                      onClick={() =>
                        handleUpdateBibleBook(book.name, book.chapters, book.chapters)
                      }
                      disabled={isDone}
                      className="px-2 py-1 rounded-lg border border-border hover:bg-muted disabled:opacity-40 text-[10px] font-semibold"
                    >
                      All
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4 Books Study Section */}
      <div className="space-y-4 pt-4 border-t border-border">
        <h3 className="text-base font-bold text-foreground">4 Books Reading Log</h3>
        <form
          onSubmit={handleAddBook}
          className="p-4 rounded-2xl border border-border bg-card/60 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
        >
          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">Book Title *</label>
            <input
              type="text"
              value={newBookTitle}
              onChange={(e) => setNewBookTitle(e.target.value)}
              placeholder="e.g. Go Pro / Think and Grow Rich"
              required
              className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">Total Pages</label>
            <input
              type="number"
              min="10"
              value={newBookPages}
              onChange={(e) => setNewBookPages(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
            />
          </div>
          <button
            type="submit"
            className="py-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Book</span>
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {books.map((book) => {
            const pct = Math.min(100, Math.round((book.pages_read / book.total_pages) * 100));
            return (
              <div
                key={book.id}
                className="p-4 rounded-2xl border border-border bg-card/60 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-foreground">{book.book_title}</h4>
                  <span className="text-xs font-mono text-amber-400">
                    {book.pages_read} / {book.total_pages} pages ({pct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-amber-500 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleLogPages(book, 20)}
                    disabled={book.status === "completed"}
                    className="px-3 py-1.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 disabled:opacity-40 text-amber-300 text-xs font-bold"
                  >
                    +20 Pages (Daily Goal)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
