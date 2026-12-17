import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const pages = {
  "/": {
    title: "DraftGrid - Free Online Text Editor and Writing Tools",
    description:
      "DraftGrid is a free online text editor for case conversion, whitespace cleanup, find and replace, spelling suggestions, word counts, and writing summaries.",
  },
  "/about": {
    title: "About DraftGrid - Private Browser-Based Writing Tools",
    description:
      "Learn how DraftGrid provides private text transformation, editing, spelling review, and writing statistics entirely in your browser.",
  },
};

function setMeta(selector, attribute, value) {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement("meta");
    const [nameType, nameValue] = selector
      .replace("meta[", "")
      .replace("]", "")
      .split("=");
    element.setAttribute(nameType, nameValue.replaceAll('"', ""));
    document.head.appendChild(element);
  }
  element.setAttribute(attribute, value);
}

export default function Seo() {
  const location = useLocation();

  useEffect(() => {
    const base = import.meta.env.BASE_URL.replace(/\/$/, "");
    const route = location.pathname.replace(new RegExp(`^${base}`), "") || "/";
    const page = pages[route] || pages["/"];
    const origin = window.location.origin;
    const canonicalPath = route === "/" ? `${base}/` : `${base}${route}`;
    const canonical = `${origin}${canonicalPath}`;
    const image = `${origin}${base}/logo512.png`;

    document.title = page.title;
    document.documentElement.lang = "en";

    setMeta('meta[name="description"]', "content", page.description);
    setMeta('meta[property="og:title"]', "content", page.title);
    setMeta('meta[property="og:description"]', "content", page.description);
    setMeta('meta[property="og:url"]', "content", canonical);
    setMeta('meta[property="og:image"]', "content", image);
    setMeta('meta[name="twitter:title"]', "content", page.title);
    setMeta('meta[name="twitter:description"]', "content", page.description);
    setMeta('meta[name="twitter:image"]', "content", image);

    let canonicalElement = document.head.querySelector('link[rel="canonical"]');
    if (!canonicalElement) {
      canonicalElement = document.createElement("link");
      canonicalElement.rel = "canonical";
      document.head.appendChild(canonicalElement);
    }
    canonicalElement.href = canonical;
  }, [location.pathname]);

  return null;
}
