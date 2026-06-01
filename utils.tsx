import React from "react";

// Format ISO date strings into a readable Arabic format
export function formatArabicDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("ar-EG", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (e) {
    return dateString;
  }
}

// Custom simple parser to safely convert Markdown parts into beautiful React CSS elements
export function parseMarkdown(text: string): React.ReactNode {
  if (!text) return null;

  const lines = text.split("\n");
  const elements: React.ReactNode[] = [];
  let inList = false;
  let listItems: React.ReactNode[] = [];
  let inTable = false;
  let tableHeaders: string[] = [];
  let tableRows: string[][] = [];

  const flushList = (key: string) => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${key}`} className="list-disc pr-6 mb-4 space-y-1 text-slate-705 list-inside">
          {listItems}
        </ul>
      );
      listItems = [];
    }
    inList = false;
  };

  const flushTable = (key: string) => {
    if (tableHeaders.length > 0 || tableRows.length > 0) {
      elements.push(
        <div key={`table-container-${key}`} className="overflow-x-auto my-4 rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            {tableHeaders.length > 0 && (
              <thead className="bg-slate-50">
                <tr>
                  {tableHeaders.map((header, i) => (
                    <th key={i} className="px-4 py-3 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody className="bg-white divide-y divide-slate-100">
              {tableRows.map((row, i) => (
                <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-slate-50/50"}>
                  {row.map((cell, j) => (
                    <td key={j} className="px-4 py-3 text-slate-600 border-b border-slate-100 font-sans">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      tableHeaders = [];
      tableRows = [];
    }
    inTable = false;
  };

  // Convert **bold** internally
  const formatText = (txt: string) => {
    const parts = txt.split(/\*\*(.*?)\*\*/g);
    return parts.map((part, i) => {
      if (i % 2 === 1) {
        return <strong key={i} className="font-bold text-slate-900">{part}</strong>;
      }
      return part;
    });
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    // Table divider line, skip
    if (inTable && line.startsWith("|") && (line.includes("---") || line.includes("-:-"))) {
      continue;
    }

    // Header 1, 2, 3
    if (line.startsWith("#")) {
      flushList(String(i));
      flushTable(String(i));

      let level = 0;
      while (rawLine[level] === "#") level++;
      const textOnly = rawLine.substring(level).trim();
      const style = level === 1 
        ? "text-xl font-extrabold text-slate-905 mt-6 mb-3 border-b border-slate-200 pb-2" 
        : level === 2 
          ? "text-lg font-bold text-slate-800 mt-5 mb-2" 
          : "text-md font-bold text-teal-800 mt-4 mb-2";

      elements.push(
        React.createElement(`h${Math.min(level + 1, 6)}`, { key: i, className: style }, formatText(textOnly))
      );
      continue;
    }

    // Quotes
    if (line.startsWith(">")) {
      flushList(String(i));
      flushTable(String(i));
      const content = line.substring(1).trim();
      elements.push(
        <blockquote key={i} className="border-r-4 border-teal-600 bg-teal-50/80 p-3 my-3 rounded-l-md text-teal-900 leading-relaxed font-semibold">
          {formatText(content)}
        </blockquote>
      );
      continue;
    }

    // Tables
    if (line.startsWith("|")) {
      flushList(String(i));
      inTable = true;
      const cells = line.split("|").map(c => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
      
      if (tableHeaders.length === 0 && tableRows.length === 0) {
        tableHeaders = cells;
      } else {
        tableRows.push(cells);
      }
      continue;
    } else if (inTable) {
      flushTable(String(i));
    }

    // Bullet Lists
    if (line.startsWith("- ") || line.startsWith("* ")) {
      flushTable(String(i));
      inList = true;
      const content = line.substring(2).trim();
      listItems.push(
        <li key={i} className="leading-relaxed list-inside list-disc">
          {formatText(content)}
        </li>
      );
      continue;
    } else if (inList) {
      flushList(String(i));
    }

    // Empty Lines
    if (line === "") {
      elements.push(<div key={i} className="h-2" />);
      continue;
    }

    // Default Paragraphs
    elements.push(
      <p key={i} className="text-slate-700 leading-relaxed font-sans mb-3 text-[14.5px]">
        {formatText(line)}
      </p>
    );
  }

  // Flush remaining lists or tables
  flushList("end");
  flushTable("end");

  return <div className="markdown-body leading-relaxed space-y-1">{elements}</div>;
}
