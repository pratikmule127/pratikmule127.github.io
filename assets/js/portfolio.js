(() => {
  "use strict";

  const DRAFT_KEY = "pm_portfolio_draft_v1";
  const LOCAL_IMAGES_KEY = "pm_local_images_v1";
  const LOCAL_FILES_KEY = "pm_local_files_v1";

  let localImagesCache = null;
  let localFilesCache = null;

  const ROOT_PREFIX = (() => {
    const script = document.querySelector('script[src*="assets/js/portfolio.js"]');
    const src = script ? script.getAttribute("src") || "" : "";
    const idx = src.indexOf("assets/js/portfolio.js");
    if (idx > 0) return src.slice(0, idx);
    return location.pathname.includes("/projects/html/") ? "../../" : "";
  })();

  const LEGACY_IMAGE_MAP = {
    "pratik-mule.jpeg": "images/profile/pratik-mule.jpeg",
    "pratik-mule-guest-speaker.jpeg": "images/guest-speaker/pratik-mule-guest-speaker.jpeg",
    "pratik-mule-guest-speaker2.jpeg": "images/guest-speaker/pratik-mule-guest-speaker2.jpeg",
    "pratik-mule-asude-foundation.jpeg": "images/events/pratik-mule-asude-foundation.jpeg",
    "pratik-mule-asude-foundation2.jpeg": "images/events/pratik-mule-asude-foundation2.jpeg",
    "pratik-mule-asude-foundation3.jpeg": "images/events/pratik-mule-asude-foundation3.jpeg",
    "pratik-mule-it-career-guidance.jpeg": "images/events/pratik-mule-it-career-guidance.jpeg",
    "pratik-mule-it-career-guidance2.jpeg": "images/events/pratik-mule-it-career-guidance2.jpeg",
    "pratik-mule-it-career-guidance3.jpeg": "images/events/pratik-mule-it-career-guidance3.jpeg",
    "pratik-mule-it-career-guidance4.jpeg": "images/events/pratik-mule-it-career-guidance4.jpeg"
  };

  function isLocalPreview() {
    return (
      location.hostname === "localhost" ||
      location.hostname === "127.0.0.1" ||
      location.hostname === "::1" ||
      new URLSearchParams(location.search).has("preview")
    );
  }

  function getLocalMap(key, cacheRef) {
    if (cacheRef) return cacheRef;
    if (!isLocalPreview()) return {};
    try {
      return JSON.parse(localStorage.getItem(key) || "{}") || {};
    } catch {
      return {};
    }
  }

  function getLocalImagesMap() {
    localImagesCache = getLocalMap(LOCAL_IMAGES_KEY, localImagesCache);
    return localImagesCache;
  }

  function getLocalFilesMap() {
    localFilesCache = getLocalMap(LOCAL_FILES_KEY, localFilesCache);
    return localFilesCache;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatInlineBold(text) {
    return escapeHtml(text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  }

  function isSafeUrl(url) {
    if (!url || typeof url !== "string") return false;
    const trimmed = url.trim();
    if (
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("data:image/") ||
      trimmed.startsWith("data:application/pdf")
    ) {
      return true;
    }
    return !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  }

  function safeHref(url) {
    return isSafeUrl(url) ? escapeHtml(url.trim()) : "#";
  }

  function normalizeAssetPath(pathStr) {
    if (!pathStr) return "";
    let s = String(pathStr).trim();
    if (LEGACY_IMAGE_MAP[s]) s = LEGACY_IMAGE_MAP[s];
    const covMatch = s.match(/^images\/projects\/[^/]+\/cover\/(.+)$/);
    if (covMatch) s = `projects/images/cover/${covMatch[1]}`;
    const shotMatch = s.match(/^images\/projects\/[^/]+\/screenshots\/(.+)$/);
    if (shotMatch) s = `projects/images/screenshots/${shotMatch[1]}`;
    return s;
  }

  function resolveMediaSrc(src) {
    if (!src) return "";
    const mapped = normalizeAssetPath(src);
    const localMap = getLocalImagesMap();
    if (localMap[mapped] && isSafeUrl(localMap[mapped])) {
      return localMap[mapped];
    }
    if (!isSafeUrl(mapped)) return "";
    if (/^(https?:\/\/|data:|\/|\.\.\/)/i.test(mapped)) return mapped;
    return `${ROOT_PREFIX}${mapped}`;
  }

  function resolveFileSrc(path) {
    if (!path) return "";
    const trimmed = String(path).trim();
    const localMap = getLocalFilesMap();
    if (localMap[trimmed] && isSafeUrl(localMap[trimmed])) {
      return localMap[trimmed];
    }
    if (!isSafeUrl(trimmed)) return "";
    if (/^(https?:\/\/|data:|\/|\.\.\/)/i.test(trimmed)) return trimmed;
    return `${ROOT_PREFIX}${trimmed}`;
  }

  function normalizeDetailHref(detailUrl) {
    if (!detailUrl) return "";
    const s = String(detailUrl).trim();
    if (/^(https?:\/\/|\/|\.\.\/|projects\/html\/)/i.test(s)) return s;
    if (s.toLowerCase().endsWith(".html") && !s.includes("/")) return `projects/html/${s}`;
    return s;
  }

  function isExternalUrl(url) {
    return typeof url === "string" && /^https?:\/\//i.test(url.trim());
  }

  function externalAttrs(url) {
    return isExternalUrl(url) ? ' target="_blank" rel="noopener noreferrer"' : "";
  }

  function extractYouTubeId(url) {
    if (!url || typeof url !== "string") return "";
    try {
      const parsed = new URL(url.trim());
      const host = parsed.hostname.replace(/^www\./, "");
      if (host === "youtu.be") {
        const id = parsed.pathname.slice(1).split("/")[0];
        return /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : "";
      }
      if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
        if (parsed.pathname === "/watch") {
          const id = parsed.searchParams.get("v") || "";
          return /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : "";
        }
        const match = parsed.pathname.match(/^\/(shorts|embed|live)\/([a-zA-Z0-9_-]{6,15})/);
        if (match) return match[2];
      }
    } catch {
      return "";
    }
    return "";
  }

  function statusBadgeClass(status) {
    const s = String(status || "").toLowerCase();
    if (s === "live") return "badge-live";
    if (s === "beta") return "badge-beta";
    if (s.includes("open")) return "badge-oss";
    if (s === "archived") return "badge-archived";
    return "badge-neutral";
  }

  function getSocialIcon(label) {
    const key = String(label || "").toLowerCase();
    if (key.includes("github") || key.includes("nexvelor cloud")) {
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/></svg>';
    }
    if (key.includes("linkedin")) {
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14m-.5 15.5v-5.3a3.26 3.26 0 00-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 011.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 001.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 00-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>';
    }
    if (key.includes("youtube")) {
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>';
    }
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>';
  }

  function updateMeta(attrName, attrValue, content) {
    if (content === undefined || content === null) return;
    let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attrName, attrValue);
      document.head.appendChild(el);
    }
    el.setAttribute("content", String(content));
  }

  function absSiteUrl(pathOrUrl, base) {
    if (!pathOrUrl) return "";
    if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
    const cleanBase = (base || "https://pratikmule127.github.io/").replace(/\/+$/, "");
    const cleanPath = String(pathOrUrl).replace(/^\/+/, "");
    return `${cleanBase}/${cleanPath}`;
  }

  function syncSeo(data) {
    const seo = data.seo;
    if (!seo) return;
    if (seo.title) document.title = seo.title;
    updateMeta("name", "description", seo.description);
    updateMeta("name", "keywords", seo.keywords);
    updateMeta("name", "author", seo.author);
    updateMeta("name", "robots", seo.robots);
    updateMeta("property", "og:type", seo.ogType);
    updateMeta("property", "profile:first_name", seo.profileFirstName);
    updateMeta("property", "profile:last_name", seo.profileLastName);
    updateMeta("property", "og:title", seo.ogTitle);
    updateMeta("property", "og:description", seo.ogDescription);
    updateMeta("property", "og:url", seo.ogUrl);
    updateMeta("property", "og:image", seo.ogImage);
    updateMeta("property", "og:image:alt", seo.ogImageAlt);
    updateMeta("name", "twitter:card", seo.twitterCard);
    updateMeta("name", "twitter:title", seo.twitterTitle);
    updateMeta("name", "twitter:description", seo.twitterDescription);
    updateMeta("name", "twitter:image", seo.twitterImage);

    if (seo.canonical) {
      let link = document.head.querySelector('link[rel="canonical"]');
      if (!link) {
        link = document.createElement("link");
        link.rel = "canonical";
        document.head.appendChild(link);
      }
      link.href = seo.canonical;
    }

    if (seo.jsonLd) {
      const ld = seo.jsonLd;
      const siteRoot = seo.canonical || ld.url || "https://pratikmule127.github.io/";
      const personId = ld.personId || "https://pratikmule127.github.io/#pratik";
      const worksFor = (ld.worksFor || []).map((org) => {
        const obj = { "@type": "Organization", name: org.name };
        if (org.url) obj.url = org.url;
        return obj;
      });

      const graph = [
        {
          "@type": "ProfilePage",
          "@id": ld.profileId || "https://pratikmule127.github.io/#profile",
          url: siteRoot,
          dateCreated: ld.dateCreated || "2026-01-01T00:00:00+05:30",
          dateModified: ld.dateModified || new Date().toISOString(),
          mainEntity: { "@id": personId }
        },
        {
          "@type": "Person",
          "@id": personId,
          identifier: ld.identifier || "Q142309355",
          name: ld.name || "Pratik Mule",
          alternateName: ld.alternateName || [],
          description: ld.description || "",
          jobTitle: ld.jobTitle || "",
          url: siteRoot,
          worksFor,
          hasCredential: (ld.hasCredential || []).map((cred) => ({
            "@type": "EducationalOccupationalCredential",
            credentialCategory: cred.credentialCategory || "certification",
            name: cred.name
          })),
          address: {
            "@type": "PostalAddress",
            addressLocality: ld.address?.addressLocality || "",
            addressRegion: ld.address?.addressRegion || "",
            addressCountry: ld.address?.addressCountry || "IN"
          },
          image: ld.images || [],
          knowsLanguage: ld.knowsLanguage || [],
          knowsAbout: ld.knowsAbout || [],
          sameAs: ld.sameAs || []
        },
        ...(ld.websites || []).map((site) => ({
          "@type": "WebSite",
          name: site.name,
          url: site.url,
          creator: { "@id": personId }
        }))
      ];

      (data.projects || []).forEach((proj) => {
        const appNode = {
          "@type": proj.githubUrl ? ["SoftwareApplication", "SoftwareSourceCode"] : "SoftwareApplication",
          name: proj.title,
          description: proj.description,
          url: proj.liveUrl || absSiteUrl(proj.detailUrl, siteRoot),
          author: { "@id": personId }
        };
        if (proj.githubUrl) appNode.codeRepository = proj.githubUrl;
        if (proj.coverImage && !proj.coverImage.startsWith("data:")) {
          appNode.image = absSiteUrl(proj.coverImage, siteRoot);
        }
        graph.push(appNode);

        const ytId = extractYouTubeId(proj.youtubeUrl);
        if (ytId) {
          graph.push({
            "@type": "VideoObject",
            name: `${proj.title} Demo Video`,
            description: proj.description,
            thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
            embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}`,
            contentUrl: proj.youtubeUrl,
            author: { "@id": personId }
          });
        }

        (proj.blogPosts || []).forEach((post) => {
          if (post.url) {
            graph.push({
              "@type": "Article",
              headline: post.title || proj.title,
              url: post.url,
              author: { "@id": personId }
            });
          }
        });
      });

      (data.blog?.articles || []).forEach((art) => {
        if (art.url) {
          const node = {
            "@type": "BlogPosting",
            headline: art.title,
            description: art.summary || "",
            url: art.url,
            author: { "@id": personId }
          };
          if (art.publishedDate) node.datePublished = art.publishedDate;
          if (art.coverImage && !art.coverImage.startsWith("data:")) {
            node.image = absSiteUrl(art.coverImage, siteRoot);
          }
          graph.push(node);
        }
      });

      (data.customSections || []).forEach((sec) => {
        if (sec.visible === false) return;
        (sec.items || []).forEach((item) => {
          const ytId = extractYouTubeId(item.youtubeUrl);
          if (ytId) {
            graph.push({
              "@type": "VideoObject",
              name: item.title || sec.title,
              description: item.text || sec.subtitle || "",
              thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
              embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}`,
              contentUrl: item.youtubeUrl,
              author: { "@id": personId }
            });
          }
          if (item.blogUrl) {
            graph.push({
              "@type": "BlogPosting",
              headline: item.title || item.blogLabel || sec.title,
              url: item.blogUrl,
              author: { "@id": personId }
            });
          }
        });
      });

      const script = document.getElementById("json-ld-data");
      if (script) {
        script.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2);
      }
    }
  }

  function renderExtraMediaLinks({ githubUrl, blogPosts, youtubeUrl, screenshots, projIdx, title }) {
    const links = [];
    if (githubUrl && isSafeUrl(githubUrl)) {
      links.push(`<a class="mini-link" href="${safeHref(githubUrl)}"${externalAttrs(githubUrl)}>GitHub Source ↗</a>`);
    }
    if (Array.isArray(blogPosts)) {
      blogPosts.forEach((post) => {
        if (post?.url && isSafeUrl(post.url)) {
          links.push(
            `<a class="mini-link" href="${safeHref(post.url)}"${externalAttrs(post.url)}>${escapeHtml(post.title || "Read Article")} ↗</a>`
          );
        }
      });
    }
    if (Array.isArray(screenshots) && screenshots.filter((s) => resolveMediaSrc(s.src)).length > 0) {
      const count = screenshots.filter((s) => resolveMediaSrc(s.src)).length;
      links.push(
        `<button type="button" class="mini-link" data-proj-shots="${projIdx}">Screenshots (${count})</button>`
      );
    }
    const ytId = extractYouTubeId(youtubeUrl);
    if (ytId) {
      links.push(
        `<button type="button" class="mini-link mini-link-video" data-yt-id="${escapeHtml(ytId)}" data-yt-title="${escapeHtml(title || "Video Preview")}">▶ Watch Video</button>`
      );
    }
    return links.length ? `<div class="card-extra-links">${links.join("")}</div>` : "";
  }

  function buildCustomSectionElement(sec) {
    const section = document.createElement("section");
    section.id = `section-${sec.id || "custom"}`;
    section.className = "section";
    if (sec.visible === false) section.hidden = true;

    const kicker = escapeHtml(sec.kicker || "Featured");
    const subtitle = sec.subtitle ? `<p class="section-subtitle">${escapeHtml(sec.subtitle)}</p>` : "";
    const bodyBlock = sec.body ? `<div class="about-card" style="margin-bottom:16px"><p>${formatInlineBold(sec.body)}</p></div>` : "";
    const items = Array.isArray(sec.items) ? sec.items : [];
    let itemsHtml = "";

    if (sec.layout === "text") {
      itemsHtml = items
        .map((item) => {
          const extra = renderExtraMediaLinks({
            blogPosts: item.blogUrl ? [{ title: item.blogLabel || "Read Article", url: item.blogUrl }] : [],
            youtubeUrl: item.youtubeUrl,
            title: item.title
          });
          const extBtn = item.externalUrl
            ? `<div class="card-actions"><a class="btn btn-secondary" href="${safeHref(item.externalUrl)}"${externalAttrs(item.externalUrl)}>${escapeHtml(item.externalLabel || "Open Link")} ↗</a></div>`
            : "";
          return `<div class="about-card" style="margin-bottom:14px">${item.title ? `<h3 style="margin-bottom:8px">${escapeHtml(item.title)}</h3>` : ""}<p>${formatInlineBold(item.text || "")}</p>${extra}${extBtn}</div>`;
        })
        .join("");
    } else if (sec.layout === "list") {
      itemsHtml = `<div class="custom-list">${items
        .map((item) => {
          const ytId = extractYouTubeId(item.youtubeUrl);
          const tags = Array.isArray(item.tags) && item.tags.length
            ? `<ul class="mini-tags">${item.tags.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>`
            : "";
          return `
            <article class="list-row">
              <div class="list-row-main">
                <h3>${escapeHtml(item.title)}</h3>
                ${item.text ? `<p>${escapeHtml(item.text)}</p>` : ""}
                ${tags}
              </div>
              <div class="list-row-actions">
                ${item.externalUrl ? `<a class="btn btn-primary" href="${safeHref(item.externalUrl)}"${externalAttrs(item.externalUrl)}>${escapeHtml(item.externalLabel || "Visit")} ↗</a>` : ""}
                ${item.blogUrl ? `<a class="btn btn-secondary" href="${safeHref(item.blogUrl)}"${externalAttrs(item.blogUrl)}>${escapeHtml(item.blogLabel || "Read Blog")} ↗</a>` : ""}
                ${ytId ? `<button type="button" class="btn btn-secondary" data-yt-id="${escapeHtml(ytId)}" data-yt-title="${escapeHtml(item.title)}">▶ Watch</button>` : ""}
              </div>
            </article>
          `;
        })
        .join("")}</div>`;
    } else if (sec.layout === "gallery") {
      itemsHtml = `<div class="grid gallery-grid">${items
        .map((item) => {
          const resolved = resolveMediaSrc(item.image);
          const media = resolved
            ? `<div class="gallery-media" role="button" tabindex="0" data-lightbox-src="${escapeHtml(resolved)}" data-lightbox-caption="${escapeHtml(item.text || item.imageAlt || item.title || "")}"><img src="${escapeHtml(resolved)}" alt="${escapeHtml(item.imageAlt || item.title || "")}" title="${escapeHtml(item.imageTitle || item.title || "")}" loading="lazy"></div>`
            : "";
          return `
            <figure class="card gallery-card">
              ${media}
              ${item.title ? `<h3>${escapeHtml(item.title)}</h3>` : ""}
              ${item.text ? `<figcaption>${escapeHtml(item.text)}</figcaption>` : ""}
            </figure>
          `;
        })
        .join("")}</div>`;
    } else {
      itemsHtml = `<div class="grid projects-grid">${items
        .map((item) => {
          const resolved = resolveMediaSrc(item.image);
          const cover = resolved
            ? `<div class="project-cover"><img src="${escapeHtml(resolved)}" alt="${escapeHtml(item.imageAlt || item.title || "")}" title="${escapeHtml(item.imageTitle || item.title || "")}" loading="lazy"></div>`
            : "";
          const ytId = extractYouTubeId(item.youtubeUrl);
          const ytPoster = !resolved && ytId
            ? `<button type="button" class="youtube-poster" data-yt-id="${escapeHtml(ytId)}" data-yt-title="${escapeHtml(item.title)}" aria-label="Play ${escapeHtml(item.title)} video"><img src="https://i.ytimg.com/vi/${escapeHtml(ytId)}/hqdefault.jpg" alt="${escapeHtml(item.title)} video thumbnail" loading="lazy"><span class="youtube-play-badge" aria-hidden="true">▶</span></button>`
            : "";
          const tags = Array.isArray(item.tags) && item.tags.length
            ? `<ul class="mini-tags">${item.tags.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>`
            : "";
          const extra = renderExtraMediaLinks({
            blogPosts: item.blogUrl ? [{ title: item.blogLabel || "Read Article", url: item.blogUrl }] : [],
            youtubeUrl: resolved ? item.youtubeUrl : "",
            title: item.title
          });
          const extBtn = item.externalUrl
            ? `<div class="card-actions"><a class="btn btn-primary" href="${safeHref(item.externalUrl)}"${externalAttrs(item.externalUrl)}>${escapeHtml(item.externalLabel || "Open Link")} ↗</a></div>`
            : "";
          return `
            <article class="card">
              ${cover}
              ${item.title ? `<div class="card-top"><h3>${escapeHtml(item.title)}</h3></div>` : ""}
              ${item.text ? `<p>${escapeHtml(item.text)}</p>` : ""}
              ${ytPoster}
              ${tags}
              ${extra}
              ${extBtn}
            </article>
          `;
        })
        .join("")}</div>`;
    }

    section.innerHTML = `
      <div class="section-header">
        <h2>${escapeHtml(sec.title || "Section")}</h2>
        <span class="section-kicker">${kicker}</span>
      </div>
      ${subtitle}
      ${bodyBlock}
      ${itemsHtml}
    `;
    return section;
  }

  let currentProjectsRef = [];

  function renderPortfolio(data) {
    if (!data || typeof data !== "object") return;
    syncSeo(data);
    currentProjectsRef = Array.isArray(data.projects) ? data.projects : [];

    // Profile & Hero
    const profile = data.profile || {};
    const avatarEl = document.getElementById("hero-avatar");
    const avatarSrc = resolveMediaSrc(profile.photo);
    if (avatarEl && avatarSrc) {
      avatarEl.src = avatarSrc;
      avatarEl.alt = profile.photoAlt || profile.name || "Pratik Mule";
      avatarEl.title = profile.photoTitle || profile.name || "Pratik Mule";
    }
    const statusEl = document.getElementById("hero-status");
    if (statusEl) {
      if (profile.statusText) {
        statusEl.style.display = "inline-flex";
        statusEl.innerHTML = `<span class="status-dot" aria-hidden="true"></span>${escapeHtml(profile.statusText)}`;
      } else {
        statusEl.style.display = "none";
      }
    }
    const nameEl = document.getElementById("hero-name");
    if (nameEl && profile.name) nameEl.textContent = profile.name;
    const roleEl = document.getElementById("hero-headline");
    if (roleEl && profile.headline) roleEl.textContent = profile.headline;
    const locEl = document.getElementById("hero-location-text");
    if (locEl && profile.location) locEl.textContent = profile.location;

    const linksEl = document.getElementById("hero-links");
    if (linksEl && Array.isArray(profile.socialLinks)) {
      linksEl.innerHTML = profile.socialLinks
        .map((link) => {
          const rel = escapeHtml(link.rel || "me");
          const url = safeHref(link.url);
          const ext = isExternalUrl(link.url) ? ` target="_blank" rel="${rel} noopener noreferrer"` : ` rel="${rel}"`;
          return `<a href="${url}"${ext}>${getSocialIcon(link.label)}<span>${escapeHtml(link.label)}</span></a>`;
        })
        .join("");
    }

    // Resume CTA (Hero + Navbar)
    const resume = data.resume || {};
    const activeResume = Array.isArray(resume.files)
      ? resume.files.find((f) => f.id === resume.activeId) || resume.files[0]
      : null;
    const resumeHref = activeResume ? resolveFileSrc(activeResume.path) : "";
    const showResume = Boolean(resume.visible !== false && activeResume && resumeHref);
    const resumeLabel = escapeHtml(resume.buttonLabel || "Download Resume");
    const heroResumeWrap = document.getElementById("hero-resume-wrap");
    const navResumeLink = document.getElementById("nav-resume-link");
    if (heroResumeWrap) {
      heroResumeWrap.hidden = !showResume;
      if (showResume) {
        const dlName = escapeHtml(activeResume.filename || "Pratik-Mule-Resume.pdf");
        const targetAttr = resumeHref.startsWith("data:") ? "" : ' target="_blank" rel="noopener noreferrer"';
        heroResumeWrap.innerHTML = `<a class="btn btn-primary" href="${escapeHtml(resumeHref)}" download="${dlName}"${targetAttr}>↓ ${resumeLabel}</a>`;
      } else {
        heroResumeWrap.innerHTML = "";
      }
    }
    if (navResumeLink) {
      navResumeLink.hidden = !showResume;
      if (showResume) {
        navResumeLink.href = resumeHref;
        navResumeLink.setAttribute("download", activeResume.filename || "Pratik-Mule-Resume.pdf");
        if (resumeHref.startsWith("data:")) {
          navResumeLink.removeAttribute("target");
          navResumeLink.removeAttribute("rel");
        } else {
          navResumeLink.setAttribute("target", "_blank");
          navResumeLink.setAttribute("rel", "noopener noreferrer");
        }
        navResumeLink.textContent = resumeLabel;
      }
    }

    // About
    const about = data.about || {};
    const aboutHeadingEl = document.getElementById("about-heading");
    if (aboutHeadingEl && about.heading) aboutHeadingEl.textContent = about.heading;
    const aboutTextEl = document.getElementById("about-text");
    if (aboutTextEl && about.text) {
      aboutTextEl.innerHTML = formatInlineBold(about.text);
    }

    // Live Projects
    const projectsGrid = document.getElementById("projects-grid");
    if (projectsGrid && Array.isArray(data.projects)) {
      projectsGrid.innerHTML = data.projects
        .map((proj, pIdx) => {
          const title = escapeHtml(proj.title);
          const desc = escapeHtml(proj.description);
          const liveUrl = safeHref(proj.liveUrl);
          const detailNorm = normalizeDetailHref(proj.detailUrl);
          const detailUrl = detailNorm ? safeHref(detailNorm) : "";
          const detailLabel = escapeHtml(proj.detailLabel || `${proj.title} details`);
          const status = proj.status
            ? `<span class="badge ${statusBadgeClass(proj.status)}">${escapeHtml(proj.status)}</span>`
            : "";
          const coverSrc = resolveMediaSrc(proj.coverImage);
          const coverHtml = coverSrc
            ? `<div class="project-cover"><img src="${escapeHtml(coverSrc)}" alt="${escapeHtml(proj.coverAlt || proj.title)}" title="${escapeHtml(proj.coverTitle || proj.title)}" loading="lazy"></div>`
            : "";
          const tags = Array.isArray(proj.tags) && proj.tags.length
            ? `<ul class="mini-tags">${proj.tags.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>`
            : "";
          const extraLinks = renderExtraMediaLinks({
            githubUrl: proj.githubUrl,
            blogPosts: proj.blogPosts,
            youtubeUrl: proj.youtubeUrl,
            screenshots: proj.screenshots,
            projIdx: pIdx,
            title: proj.title
          });
          const titleHtml = detailUrl ? `<a href="${detailUrl}">${title}</a>` : title;
          const detailBtn = detailUrl
            ? `<a class="btn btn-secondary" href="${detailUrl}">${detailLabel} →</a>`
            : "";
          return `
            <article class="card">
              ${coverHtml}
              <div class="card-top">
                <h3>${titleHtml}</h3>
                ${status}
              </div>
              <p>${desc}</p>
              ${tags}
              ${extraLinks}
              <div class="card-actions">
                <a class="btn btn-primary" href="${liveUrl}"${externalAttrs(proj.liveUrl)}>Open Live ↗</a>
                ${detailBtn}
              </div>
            </article>
          `;
        })
        .join("");
    }

    // Open Source Tools
    const toolsGrid = document.getElementById("tools-grid");
    if (toolsGrid && Array.isArray(data.openSourceTools)) {
      toolsGrid.innerHTML = data.openSourceTools
        .map((tool) => {
          const tag = tool.tag ? `<span class="badge badge-neutral">${escapeHtml(tool.tag)}</span>` : "";
          return `
            <article class="card">
              <div class="card-top">
                <h3>${escapeHtml(tool.title)}</h3>
                ${tag}
              </div>
              <p>${escapeHtml(tool.description)}</p>
              <div class="card-actions">
                <a class="btn btn-secondary" href="${safeHref(tool.url)}"${externalAttrs(tool.url)}>View on GitHub ↗</a>
              </div>
            </article>
          `;
        })
        .join("");
    }

    // Blog / Articles
    const blogSection = document.getElementById("blog");
    const blogHeading = document.getElementById("blog-heading");
    const blogIntro = document.getElementById("blog-intro");
    const blogGrid = document.getElementById("blog-grid");
    const navBlog = document.getElementById("nav-blog");
    const blogData = data.blog || {};
    const articles = Array.isArray(blogData.articles) ? blogData.articles : [];

    if (blogSection) {
      if (blogHeading && blogData.heading) blogHeading.textContent = blogData.heading;
      if (blogIntro && blogData.intro) {
        blogIntro.textContent = blogData.intro;
        blogIntro.hidden = false;
      }
      if (blogGrid) {
        if (articles.length > 0) {
          blogGrid.innerHTML = articles
            .map((art) => {
              const cover = resolveMediaSrc(art.coverImage);
              const coverHtml = cover
                ? `<div class="project-cover"><img src="${escapeHtml(cover)}" alt="${escapeHtml(art.coverAlt || art.title)}" title="${escapeHtml(art.coverTitle || art.title)}" loading="lazy"></div>`
                : "";
              const dateHtml = art.publishedDate ? `<span>${escapeHtml(art.publishedDate)}</span>` : "";
              const projTag = art.projectTag ? `<span class="badge badge-accent">${escapeHtml(art.projectTag)}</span>` : "";
              return `
                <article class="card">
                  ${coverHtml}
                  <div class="blog-meta">
                    ${art.platform ? `<span class="badge badge-neutral">${escapeHtml(art.platform)}</span>` : ""}
                    ${dateHtml}
                    ${projTag}
                  </div>
                  <div class="card-top">
                    <h3>${escapeHtml(art.title)}</h3>
                  </div>
                  <p>${escapeHtml(art.summary || "")}</p>
                  <div class="card-actions">
                    <a class="btn btn-primary" href="${safeHref(art.url)}"${externalAttrs(art.url)}>Read Article ↗</a>
                  </div>
                </article>
              `;
            })
            .join("");
        } else {
          blogGrid.innerHTML = '<div class="about-card"><p>No articles added yet.</p></div>';
        }
      }
    }

    // Photography Carousel
    const photoSection = document.getElementById("photography");
    const photoHeading = document.getElementById("photography-heading");
    const photoIntro = document.getElementById("photography-intro");
    const photoCarouselWrap = document.getElementById("photo-carousel-wrap");
    const photoGallery = document.getElementById("photography-gallery");
    const photoData = data.photography || {};
    const photos = Array.isArray(photoData.photos) ? photoData.photos.filter((p) => resolveMediaSrc(p.src)) : [];

    if (photoSection) {
      if (photoHeading && photoData.heading) photoHeading.textContent = photoData.heading;
      if (photoIntro && photoData.intro) photoIntro.textContent = photoData.intro;
      if (photoGallery) {
        if (photos.length > 0) {
          if (photoCarouselWrap) photoCarouselWrap.hidden = false;
          photoGallery.hidden = false;
          photoGallery.innerHTML = photos
            .map((item) => {
              const resolved = resolveMediaSrc(item.src);
              return `
                <figure class="card gallery-card photo-slide">
                  <div class="gallery-media" role="button" tabindex="0" data-lightbox-src="${escapeHtml(resolved)}" data-lightbox-caption="${escapeHtml(item.caption || item.alt || "")}">
                    <img src="${escapeHtml(resolved)}" alt="${escapeHtml(item.alt || item.caption || "Photography by Pratik Mule")}" title="${escapeHtml(item.title || item.caption || "")}" loading="lazy">
                  </div>
                  ${item.caption ? `<figcaption>${escapeHtml(item.caption)}</figcaption>` : ""}
                </figure>
              `;
            })
            .join("");
        } else {
          if (photoCarouselWrap) photoCarouselWrap.hidden = true;
          photoGallery.hidden = true;
          photoGallery.innerHTML = "";
        }
      }
    }

    // Skills
    const skillsList = document.getElementById("skills-list");
    if (skillsList && Array.isArray(data.skills)) {
      skillsList.innerHTML = data.skills.map((s) => `<li>${escapeHtml(s)}</li>`).join("");
    }

    // Credentials
    const credentialsGrid = document.getElementById("credentials-grid");
    if (credentialsGrid && Array.isArray(data.credentials)) {
      credentialsGrid.innerHTML = data.credentials
        .map((cred) => {
          const badge = cred.badge ? `<span class="badge badge-accent">${escapeHtml(cred.badge)}</span>` : "";
          return `
            <div class="card">
              <div class="card-top">
                <h3>${escapeHtml(cred.title)}</h3>
                ${badge}
              </div>
              <p>${escapeHtml(cred.description)}</p>
            </div>
          `;
        })
        .join("");
    }

    // Community Talks
    const talksGrid = document.getElementById("talks-grid");
    if (talksGrid && Array.isArray(data.talks)) {
      talksGrid.innerHTML = data.talks
        .map((talk) => {
          const resolved = resolveMediaSrc(talk.image);
          return `
            <figure class="card gallery-card">
              ${
                resolved
                  ? `<div class="gallery-media" role="button" tabindex="0" data-lightbox-src="${escapeHtml(resolved)}" data-lightbox-caption="${escapeHtml(talk.caption || talk.alt || "")}"><img src="${escapeHtml(resolved)}" alt="${escapeHtml(talk.alt || talk.caption || "")}" title="${escapeHtml(talk.title || talk.caption || "")}" loading="lazy"></div>`
                  : ""
              }
              <figcaption>${escapeHtml(talk.caption)}</figcaption>
            </figure>
          `;
        })
        .join("");
    }

    // Render Custom Sections & Apply Section Order + Visibility
    const container = document.getElementById("sections-container");
    const customRoot = document.getElementById("custom-sections-root");
    if (customRoot) customRoot.innerHTML = "";

    if (container) {
      const coreMap = {
        about: document.getElementById("about"),
        projects: document.getElementById("projects"),
        openSource: document.getElementById("open-source"),
        blog: document.getElementById("blog"),
        photography: document.getElementById("photography"),
        skills: document.getElementById("skills"),
        credentials: document.getElementById("credentials"),
        talks: document.getElementById("talks")
      };

      const customById = new Map();
      (data.customSections || []).forEach((sec) => {
        customById.set(sec.id, sec);
      });

      const order = Array.isArray(data.sectionOrder) && data.sectionOrder.length
        ? data.sectionOrder
        : [
            { key: "about", kind: "core", visible: true },
            { key: "projects", kind: "core", visible: true },
            { key: "openSource", kind: "core", visible: true },
            { key: "blog", kind: "core", visible: true },
            { key: "photography", kind: "core", visible: true },
            { key: "skills", kind: "core", visible: true },
            { key: "credentials", kind: "core", visible: true },
            { key: "talks", kind: "core", visible: true }
          ];

      const renderedCustom = new Set();

      order.forEach((entry) => {
        if (entry.kind === "custom" && customById.has(entry.key)) {
          const sec = customById.get(entry.key);
          sec.visible = entry.visible !== false;
          const el = buildCustomSectionElement(sec);
          container.appendChild(el);
          renderedCustom.add(entry.key);
        } else if (coreMap[entry.key]) {
          const el = coreMap[entry.key];
          let hidden = entry.visible === false;
          if (entry.key === "photography" && photos.length === 0 && photoData.showWhenEmpty === false) hidden = true;
          if (entry.key === "blog" && articles.length === 0 && blogData.showWhenEmpty !== true) hidden = true;
          el.hidden = hidden;
          if (entry.key === "blog" && navBlog) navBlog.hidden = hidden;
          container.appendChild(el);
        }
      });

      // Append any custom sections not yet in sectionOrder
      (data.customSections || []).forEach((sec) => {
        if (!renderedCustom.has(sec.id)) {
          container.appendChild(buildCustomSectionElement(sec));
        }
      });
    }

    // Footer
    const footerEl = document.getElementById("footer-text");
    if (footerEl && data.footer?.text) {
      footerEl.textContent = data.footer.text;
    }

    updatePhotoCarouselButtons();
    bindModals();
  }

  function renderDetailProjectScreenshots(data) {
    const host = document.getElementById("project-screenshots");
    const autoMain = document.querySelector("main[data-auto-detail]");
    if (!data) return;

    const currentFile = (autoMain?.dataset.detailFile || location.pathname.split("/").pop() || "").replace(/^\/+/, "");
    const currentBase = currentFile.split("/").pop();
    const pid = host?.dataset.projectId || autoMain?.dataset.projectId || "";
    const proj = (data.projects || []).find((p) => {
      if (pid && p.id === pid) return true;
      const d = (p.detailUrl || "").replace(/^\/+/, "");
      return Boolean(currentBase && d && (d === currentFile || d.split("/").pop() === currentBase));
    });
    if (!proj) return;

    if (autoMain) {
      const siteRoot = (data.seo?.canonical || "https://pratikmule127.github.io/").replace(/\/+$/, "");
      const pageUrl = `${siteRoot}/${currentFile || proj.detailUrl || ""}`;
      const metaDesc = (proj.metaDescription || "").trim() || proj.description || "";
      document.title = `${proj.title} by Pratik Mule`;
      updateMeta("name", "description", metaDesc);
      updateMeta("property", "og:title", `${proj.title} by Pratik Mule`);
      updateMeta("property", "og:description", metaDesc);
      updateMeta("property", "og:url", pageUrl);
      if (document.head.querySelector('meta[name="twitter:description"]')) {
        updateMeta("name", "twitter:description", metaDesc);
      }

      const statusEl = document.getElementById("detail-status");
      if (statusEl) {
        statusEl.textContent = proj.status || "Live Project";
        statusEl.className = `badge ${statusBadgeClass(proj.status || "Live")}`;
      }
      const titleEl = document.getElementById("detail-title");
      if (titleEl) titleEl.textContent = proj.title;

      const roleEl = document.getElementById("detail-role");
      if (roleEl && Array.isArray(proj.tags) && proj.tags.length) {
        roleEl.textContent = proj.tags.join(" · ");
      }

      const coverWrap = document.getElementById("detail-cover-wrap");
      const coverSrc = resolveMediaSrc(proj.coverImage);
      if (coverWrap) {
        if (coverSrc) {
          coverWrap.hidden = false;
          coverWrap.innerHTML = `<img src="${escapeHtml(coverSrc)}" alt="${escapeHtml(proj.coverAlt || proj.title)}" title="${escapeHtml(proj.coverTitle || proj.title)}" loading="lazy" style="width:100%;max-height:420px;object-fit:cover;border-radius:14px;border:1px solid var(--line);">`;
        } else {
          coverWrap.hidden = true;
        }
      }

      const descEl = document.getElementById("detail-description");
      if (descEl && proj.description) descEl.textContent = proj.description;

      const tagsSection = document.getElementById("detail-tags-section");
      const tagsList = document.getElementById("detail-tags");
      if (tagsList) {
        if (Array.isArray(proj.tags) && proj.tags.length) {
          if (tagsSection) tagsSection.hidden = false;
          tagsList.innerHTML = proj.tags.map((t) => `<li>${escapeHtml(t)}</li>`).join("");
        } else if (tagsSection) {
          tagsSection.hidden = true;
        }
      }

      const actionsEl = document.getElementById("detail-actions");
      if (actionsEl) {
        const btns = [];
        if (proj.liveUrl && isSafeUrl(proj.liveUrl) && proj.liveUrl !== "https://") {
          btns.push(`<a class="btn btn-primary" href="${safeHref(proj.liveUrl)}"${externalAttrs(proj.liveUrl)}>Open Live ↗</a>`);
        }
        if (proj.githubUrl && isSafeUrl(proj.githubUrl)) {
          btns.push(`<a class="btn btn-secondary" href="${safeHref(proj.githubUrl)}"${externalAttrs(proj.githubUrl)}>Source on GitHub ↗</a>`);
        }
        (proj.blogPosts || []).forEach((post) => {
          if (post?.url && isSafeUrl(post.url)) {
            btns.push(`<a class="btn btn-secondary" href="${safeHref(post.url)}"${externalAttrs(post.url)}>${escapeHtml(post.title || "Read Blog")} ↗</a>`);
          }
        });
        const ytId = extractYouTubeId(proj.youtubeUrl);
        if (ytId) {
          btns.push(`<button type="button" class="btn btn-secondary" data-yt-id="${escapeHtml(ytId)}" data-yt-title="${escapeHtml(proj.title)}">▶ Watch Video</button>`);
        }
        actionsEl.innerHTML = btns.join("\n");
      }
    }

    if (host) {
      const shots = Array.isArray(proj.screenshots) ? proj.screenshots.filter((s) => resolveMediaSrc(s.src)) : [];
      const grid = document.getElementById("detail-screenshots-grid");
      if (grid && shots.length > 0) {
        host.hidden = false;
        grid.innerHTML = shots
          .map((shot) => {
            const resolved = resolveMediaSrc(shot.src);
            return `
              <figure class="card gallery-card">
                <div class="gallery-media" role="button" tabindex="0" data-lightbox-src="${escapeHtml(resolved)}" data-lightbox-caption="${escapeHtml(shot.caption || shot.alt || proj.title)}">
                  <img src="${escapeHtml(resolved)}" alt="${escapeHtml(shot.alt || proj.title + " screenshot")}" title="${escapeHtml(shot.title || shot.caption || "")}" loading="lazy">
                </div>
                ${shot.caption ? `<figcaption>${escapeHtml(shot.caption)}</figcaption>` : ""}
              </figure>
            `;
          })
          .join("");
      }
    }
    bindModals();
  }

  // Module-level modal & carousel state so delegated handlers always stay in sync
  let lbGroup = [];
  let lbIndex = 0;
  let activeShots = [];
  let shotIdx = 0;
  let delegatedListenersBound = false;

  function updatePhotoCarouselButtons() {
    const track = document.getElementById("photography-gallery");
    const prevBtn = document.getElementById("photo-prev");
    const nextBtn = document.getElementById("photo-next");
    if (!track || !prevBtn || !nextBtn) return;

    const hasOverflow = track.scrollWidth > track.clientWidth + 4;
    prevBtn.disabled = !hasOverflow;
    nextBtn.disabled = !hasOverflow;
  }

  function scrollPhotoCarousel(dir) {
    const track = document.getElementById("photography-gallery");
    if (!track) return;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    if (maxScroll <= 2) return;

    const slide = track.querySelector(".photo-slide");
    const step = slide ? slide.getBoundingClientRect().width + 16 : Math.max(260, track.clientWidth * 0.8);

    if (dir > 0 && track.scrollLeft >= maxScroll - 4) {
      track.scrollTo({ left: 0, behavior: "smooth" });
    } else if (dir < 0 && track.scrollLeft <= 4) {
      track.scrollTo({ left: maxScroll, behavior: "smooth" });
    } else {
      track.scrollBy({ left: dir * step, behavior: "smooth" });
    }
  }

  function showLightboxAt(index) {
    const lightbox = document.getElementById("lightbox");
    const lbImg = document.getElementById("lightbox-img");
    const lbCap = document.getElementById("lightbox-caption");
    const lbCounter = document.getElementById("lightbox-counter");
    const lbPrev = document.getElementById("lightbox-prev");
    const lbNext = document.getElementById("lightbox-next");
    if (!lightbox || !lbGroup.length || !lbImg || !lbCap) return;

    lbIndex = (index + lbGroup.length) % lbGroup.length;
    const item = lbGroup[lbIndex];
    if (!isSafeUrl(item.src)) return;
    lbImg.src = item.src;
    lbImg.alt = item.caption || "Gallery preview";
    lbCap.textContent = item.caption || "";
    const multi = lbGroup.length > 1;
    if (lbCounter) lbCounter.textContent = multi ? `${lbIndex + 1} / ${lbGroup.length}` : "";
    if (lbPrev) lbPrev.hidden = !multi;
    if (lbNext) lbNext.hidden = !multi;
  }

  function openLightboxFromEl(el) {
    const lightbox = document.getElementById("lightbox");
    if (!lightbox || !el) return;
    const container = el.closest(".photo-carousel-track, .gallery-grid") || document;
    const siblings = Array.from(container.querySelectorAll(".gallery-media"));
    lbGroup = siblings.map((node) => ({
      src: node.dataset.lightboxSrc || "",
      caption: node.dataset.lightboxCaption || ""
    }));
    const idx = Math.max(0, siblings.indexOf(el));
    showLightboxAt(idx);
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
  }

  function closeLightbox() {
    const lightbox = document.getElementById("lightbox");
    const lbImg = document.getElementById("lightbox-img");
    if (!lightbox || !lbImg) return;
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    lbImg.src = "";
  }

  function showShotAt(index) {
    const shotsImg = document.getElementById("shots-img");
    const shotsCap = document.getElementById("shots-caption");
    const shotsCounter = document.getElementById("shots-counter");
    if (!activeShots.length || !shotsImg || !shotsCap) return;
    shotIdx = (index + activeShots.length) % activeShots.length;
    const item = activeShots[shotIdx];
    const src = resolveMediaSrc(item.src);
    shotsImg.src = src;
    shotsImg.alt = item.alt || item.caption || "Project screenshot";
    shotsCap.textContent = item.caption || item.alt || "";
    if (shotsCounter) shotsCounter.textContent = `${shotIdx + 1} / ${activeShots.length}`;
  }

  function openShotsModal(projIdx) {
    const shotsModal = document.getElementById("screenshots-modal");
    const proj = currentProjectsRef[projIdx];
    if (!proj || !shotsModal) return;
    activeShots = (proj.screenshots || []).filter((s) => resolveMediaSrc(s.src));
    if (!activeShots.length) return;
    showShotAt(0);
    shotsModal.classList.add("open");
    shotsModal.setAttribute("aria-hidden", "false");
  }

  function closeShotsModal() {
    const shotsModal = document.getElementById("screenshots-modal");
    const shotsImg = document.getElementById("shots-img");
    if (!shotsModal || !shotsImg) return;
    shotsModal.classList.remove("open");
    shotsModal.setAttribute("aria-hidden", "true");
    shotsImg.src = "";
  }

  function openVideo(ytId, title) {
    const vModal = document.getElementById("video-modal");
    const vFrameWrap = document.getElementById("video-frame-wrap");
    const vTitle = document.getElementById("video-modal-title");
    if (!vModal || !vFrameWrap || !/^[a-zA-Z0-9_-]{6,15}$/.test(ytId)) return;
    if (vTitle) vTitle.textContent = title || "Video Preview";
    vFrameWrap.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0" title="${escapeHtml(title || "YouTube Video")}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    vModal.classList.add("open");
    vModal.setAttribute("aria-hidden", "false");
  }

  function closeVideo() {
    const vModal = document.getElementById("video-modal");
    const vFrameWrap = document.getElementById("video-frame-wrap");
    if (!vModal || !vFrameWrap) return;
    vModal.classList.remove("open");
    vModal.setAttribute("aria-hidden", "true");
    vFrameWrap.innerHTML = "";
  }

  function bindModals() {
    requestAnimationFrame(updatePhotoCarouselButtons);
    if (delegatedListenersBound) return;
    delegatedListenersBound = true;

    document.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;

      // Photography Carousel Arrows
      if (target.closest("#photo-prev")) {
        e.preventDefault();
        scrollPhotoCarousel(-1);
        return;
      }
      if (target.closest("#photo-next")) {
        e.preventDefault();
        scrollPhotoCarousel(1);
        return;
      }

      // Lightbox Triggers & Controls
      const mediaTrigger = target.closest(".gallery-media");
      if (mediaTrigger) {
        openLightboxFromEl(mediaTrigger);
        return;
      }
      if (target.closest("#lightbox-prev")) {
        showLightboxAt(lbIndex - 1);
        return;
      }
      if (target.closest("#lightbox-next")) {
        showLightboxAt(lbIndex + 1);
        return;
      }
      if (target.closest("#lightbox-close") || target.id === "lightbox") {
        closeLightbox();
        return;
      }

      // Project Screenshots Modal
      const shotsBtn = target.closest("[data-proj-shots]");
      if (shotsBtn) {
        openShotsModal(Number(shotsBtn.dataset.projShots));
        return;
      }
      if (target.closest("#shots-prev")) {
        showShotAt(shotIdx - 1);
        return;
      }
      if (target.closest("#shots-next")) {
        showShotAt(shotIdx + 1);
        return;
      }
      if (target.closest("#shots-close") || target.id === "screenshots-modal") {
        closeShotsModal();
        return;
      }

      // Video Modal
      const ytBtn = target.closest("[data-yt-id]");
      if (ytBtn) {
        openVideo(ytBtn.dataset.ytId, ytBtn.dataset.ytTitle);
        return;
      }
      if (target.closest("#video-modal-close") || target.id === "video-modal") {
        closeVideo();
      }
    });

    document.addEventListener("keydown", (e) => {
      const lightbox = document.getElementById("lightbox");
      const shotsModal = document.getElementById("screenshots-modal");

      if (e.key === "Enter" || e.key === " ") {
        const activeMedia = document.activeElement?.closest?.(".gallery-media");
        if (activeMedia) {
          e.preventDefault();
          openLightboxFromEl(activeMedia);
          return;
        }
      }

      if (e.key === "Escape") {
        closeLightbox();
        closeShotsModal();
        closeVideo();
      } else if (lightbox && lightbox.classList.contains("open")) {
        if (e.key === "ArrowLeft") showLightboxAt(lbIndex - 1);
        if (e.key === "ArrowRight") showLightboxAt(lbIndex + 1);
      } else if (shotsModal && shotsModal.classList.contains("open")) {
        if (e.key === "ArrowLeft") showShotAt(shotIdx - 1);
        if (e.key === "ArrowRight") showShotAt(shotIdx + 1);
      }
    });

    window.addEventListener("resize", updatePhotoCarouselButtons, { passive: true });
  }

  async function init() {
    bindModals();
    const isHome = Boolean(document.getElementById("projects-grid"));
    const isDetail = Boolean(document.getElementById("project-screenshots") || document.querySelector("main[data-auto-detail]"));
    if (!isHome && !isDetail) return;

    let data = null;
    if (isLocalPreview()) {
      try {
        const draft = localStorage.getItem(DRAFT_KEY);
        if (draft) data = JSON.parse(draft);
      } catch (err) {
        console.warn("Could not read local preview draft:", err);
      }
    }

    if (!data) {
      try {
        const res = await fetch(`${ROOT_PREFIX}data/portfolio.json?t=${Date.now()}`, { cache: "no-store" });
        if (res.ok) data = await res.json();
      } catch (err) {
        console.warn("Portfolio JSON fallback active:", err);
      }
    }

    if (data) {
      if (isHome) renderPortfolio(data);
      if (isDetail) renderDetailProjectScreenshots(data);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
