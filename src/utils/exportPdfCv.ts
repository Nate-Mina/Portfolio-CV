import { profileData } from '../data/profileData';

/**
 * Normalizes hyphen date ranges to clean en-dashes and converts any
 * unsupported Unicode characters into WinAnsi-safe equivalents for jsPDF.
 */
function cleanText(raw: string): string {
  return String(raw ?? '')
    .replace(/\s-\s/g, ' \u2013 ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .trim();
}

/**
 * Generates and downloads an executive-formatted, ATS-friendly PDF Curriculum Vitae
 * for Nathaniel (Nate) K. Mina using jsPDF (loaded on demand to keep initial bundle lean).
 */
export const exportCvPdf = async (): Promise<void> => {
  const { default: jsPDF } = await import('jspdf');
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter', // 215.9 x 279.4 mm
  });

  doc.setProperties({
    title: 'Nathaniel (Nate) K. Mina — Curriculum Vitae & Resume',
    subject: 'Mechanical Engineering, Marine IT & Fiber Infrastructure, Systems Architecture & Applied AI',
    author: 'Nathaniel (Nate) K. Mina',
    keywords:
      'Nathaniel Mina, Nate Mina, Pure Computers, Mechanical Engineer, Systems Architect, Marine IT, Fiber Optics, AI, Resume, CV',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const topMargin = 14;
  const footerLineY = pageHeight - 13;
  const contentBottom = footerLineY - 5;
  const contentWidth = pageWidth - marginX * 2; // 187.9 mm
  let y = topMargin;

  // Color Palette (high-contrast print & screen ready)
  const brandDark: [number, number, number] = [15, 23, 42]; // Slate 900
  const brandAccent: [number, number, number] = [5, 150, 105]; // Emerald 600 (stronger print contrast)
  const brandBlue: [number, number, number] = [3, 105, 161]; // Sky 700 (crisp link contrast)
  const textDark: [number, number, number] = [30, 41, 59]; // Slate 800
  const textMuted: [number, number, number] = [71, 85, 105]; // Slate 600
  const lightBg: [number, number, number] = [241, 245, 249]; // Slate 100
  const ruleColor: [number, number, number] = [203, 213, 225]; // Slate 300

  const drawPageTopAccent = () => {
    doc.setFillColor(...brandAccent);
    doc.rect(marginX, 6.5, contentWidth, 0.9, 'F');
    doc.setFillColor(...brandDark);
    doc.rect(marginX, 6.5, contentWidth * 0.28, 0.9, 'F');
  };

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > contentBottom) {
      doc.addPage();
      y = topMargin + 2.5;
      drawPageTopAccent();
    }
  };

  // Draws text lines starting at (x, y) with exact lineHeight and optional per-line page breaks.
  const drawWrappedLines = (
    lines: string[],
    x: number,
    lineHeight: number,
    allowPageBreak = true
  ) => {
    for (const line of lines) {
      if (allowPageBreak) {
        ensureSpace(lineHeight + 0.5);
      }
      doc.text(line, x, y);
      y += lineHeight;
    }
  };

  // Draws a left/right two-column header row where left text wraps cleanly without colliding with right text.
  const drawTwoColumnHeader = (params: {
    leftText: string;
    leftFontSize: number;
    leftColor: [number, number, number];
    rightText: string;
    rightFontSize: number;
    rightColor: [number, number, number];
    rightBold?: boolean;
    lineHeight: number;
  }) => {
    const {
      leftText,
      leftFontSize,
      leftColor,
      rightText,
      rightFontSize,
      rightColor,
      rightBold = true,
      lineHeight,
    } = params;

    doc.setFont('helvetica', rightBold ? 'bold' : 'normal');
    doc.setFontSize(rightFontSize);
    const rightWidth = rightText ? doc.getTextWidth(rightText) : 0;
    const gap = rightText ? 5 : 0;
    const maxLeftWidth = Math.max(contentWidth - rightWidth - gap, 60);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(leftFontSize);
    const leftLines: string[] = doc.splitTextToSize(leftText, maxLeftWidth);

    // Draw first line with right-aligned metadata
    doc.setTextColor(...leftColor);
    doc.text(leftLines[0], marginX, y);

    if (rightText) {
      doc.setFont('helvetica', rightBold ? 'bold' : 'normal');
      doc.setFontSize(rightFontSize);
      doc.setTextColor(...rightColor);
      doc.text(rightText, marginX + contentWidth - rightWidth, y);
    }
    y += lineHeight;

    // Draw any wrapped continuation lines cleanly on the left
    if (leftLines.length > 1) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(leftFontSize);
      doc.setTextColor(...leftColor);
      for (let i = 1; i < leftLines.length; i++) {
        ensureSpace(lineHeight);
        doc.text(leftLines[i], marginX, y);
        y += lineHeight;
      }
    }
  };

  // Draws a section header bar and guarantees room for at least the start of the first item (no orphan headings).
  const drawSectionHeading = (title: string, minFollowingHeight = 16) => {
    ensureSpace(8.6 + minFollowingHeight);
    doc.setFillColor(...lightBg);
    doc.roundedRect(marginX, y, contentWidth, 5.8, 0.7, 0.7, 'F');

    doc.setFillColor(...brandAccent);
    doc.rect(marginX, y, 2.2, 5.8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...brandDark);
    doc.text(title.toUpperCase(), marginX + 4.8, y + 4.05);
    y += 8.6;
  };

  const drawBulletItem = (text: string, fontSize = 8.1, lineHeight = 3.4, gapAfter = 0.85) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    const bulletIndent = 4.6;
    const lines: string[] = doc.splitTextToSize(cleanText(text), contentWidth - bulletIndent);
    ensureSpace(Math.min(lines.length, 2) * lineHeight + 0.8);

    doc.setFillColor(...brandAccent);
    doc.circle(marginX + 1.6, y - 0.9, 0.62, 'F');

    doc.setTextColor(...textDark);
    drawWrappedLines(lines, marginX + bulletIndent, lineHeight, true);
    y += gapAfter;
  };

  // Helper to render a row of inline clickable/plain segments with separator "  |  "
  const drawInlineContactRow = (
    items: Array<{ label: string; url?: string; color?: [number, number, number] }>,
    fontSize = 8.0
  ) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    const separator = '  |  ';
    const sepWidth = doc.getTextWidth(separator);
    let cursorX = marginX;

    items.forEach((item, index) => {
      const textWidth = doc.getTextWidth(item.label);
      if (index > 0 && cursorX + sepWidth + textWidth > marginX + contentWidth) {
        y += 3.9;
        cursorX = marginX;
      } else if (index > 0) {
        doc.setTextColor(...ruleColor);
        doc.text(separator, cursorX, y);
        cursorX += sepWidth;
      }

      if (item.url) {
        doc.setTextColor(...(item.color || brandBlue));
        doc.textWithLink(item.label, cursorX, y, { url: item.url });
      } else {
        doc.setTextColor(...(item.color || textDark));
        doc.text(item.label, cursorX, y);
      }
      cursorX += textWidth;
    });
    y += 4.1;
  };

  // ==========================================
  // PAGE 1 DECORATION & HEADER
  // ==========================================
  drawPageTopAccent();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19.5);
  doc.setTextColor(...brandDark);
  doc.text('NATHANIEL (NATE) K. MINA', marginX, y + 4.5);
  y += 9;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.7);
  doc.setTextColor(...brandAccent);
  const subtitleLines: string[] = doc.splitTextToSize(
    'CEO & MECHANICAL ENGINEER  |  MARINE IT & FIBER INFRASTRUCTURE  |  SYSTEMS ARCHITECT',
    contentWidth
  );
  drawWrappedLines(subtitleLines, marginX, 3.8, false);
  y += 1.4;

  // Contact Row 1: Location, Phone, Emails (clickable mailto)
  drawInlineContactRow(
    [
      { label: cleanText(profileData.location), color: textDark },
      { label: profileData.phone, url: `tel:${profileData.phone.replace(/[^\d+]/g, '')}`, color: textDark },
      ...profileData.emails.map((email) => ({
        label: email,
        url: `mailto:${email}`,
        color: brandBlue,
      })),
    ],
    7.9
  );

  // Contact Row 2: Live Web Presence (clickable URLs)
  drawInlineContactRow(
    [
      { label: 'purecomp.net', url: 'https://www.PureComp.Net', color: brandBlue },
      { label: 'linkedin.com/in/dom-i-nate', url: 'https://linkedin.com/in/dom-i-nate', color: brandBlue },
      { label: 'github.com/Nate-Mina', url: 'https://github.com/Nate-Mina', color: brandBlue },
      { label: 'nate-mina.github.io/Portfolio-CV', url: 'https://nate-mina.github.io/Portfolio-CV/', color: brandBlue },
    ],
    7.9
  );

  y += 1.0;
  doc.setDrawColor(...ruleColor);
  doc.setLineWidth(0.45);
  doc.line(marginX, y, marginX + contentWidth, y);
  y += 5;

  // ==========================================
  // EXECUTIVE SUMMARY
  // ==========================================
  drawSectionHeading('Executive Summary & Systems Philosophy', 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(...textDark);

  const executiveSummary =
    'Mechanical Engineer (RIT B.S.), Systems Architect, and Founder & CEO of Pure Computers with 10+ years of experience spanning custom liquid-cooled and multi-GPU compute builds, enterprise IT infrastructure, marine networking, fiber optics, Microsoft Power Automate, and applied Generative AI workflows. Approaching technology from first principles, I treat hardware, thermal management, networking, local AI, and process automation as coupled, deterministic systems engineered for peak reliability and efficiency.';

  const summaryLines: string[] = doc.splitTextToSize(cleanText(executiveSummary), contentWidth);
  drawWrappedLines(summaryLines, marginX, 3.6, true);
  y += 2.8;

  // ==========================================
  // CORE COMPETENCIES & TECHNICAL STACK
  // ==========================================
  drawSectionHeading('Core Competencies & Technical Stack', 18);

  profileData.techStack.forEach((stack) => {
    const labelStr = `${cleanText(stack.domain)}:  `;
    const techText = cleanText(stack.technologies.join(', '));

    // Measure label width strictly while bold font is active (prevents overlap)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    const labelWidth = doc.getTextWidth(labelStr);

    const indentX = marginX + 2.5;
    const firstLineWidth = Math.max(contentWidth - 2.5 - labelWidth, 45);
    const wrapIndentWidth = contentWidth - 5.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    const allWords = techText.split(/\s+/);
    let firstLine = '';
    let splitIndex = 0;

    while (splitIndex < allWords.length) {
      const candidate = firstLine ? `${firstLine} ${allWords[splitIndex]}` : allWords[splitIndex];
      if (doc.getTextWidth(candidate) <= firstLineWidth) {
        firstLine = candidate;
        splitIndex++;
      } else {
        break;
      }
    }

    const remainingText = allWords.slice(splitIndex).join(' ');
    const extraLines: string[] = remainingText
      ? doc.splitTextToSize(remainingText, wrapIndentWidth)
      : [];

    ensureSpace((1 + extraLines.length) * 3.7 + 1.2);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...brandBlue);
    doc.text(labelStr, indentX, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...textDark);
    if (firstLine) {
      doc.text(firstLine, indentX + labelWidth, y);
    }
    y += 3.75;

    if (extraLines.length > 0) {
      drawWrappedLines(extraLines, marginX + 5.5, 3.65, true);
    }
    y += 0.7;
  });
  y += 2.2;

  // ==========================================
  // PROFESSIONAL EXPERIENCE
  // ==========================================
  drawSectionHeading('Professional Experience', 22);

  profileData.experience.forEach((job, idx) => {
    // Keep job header together with at least its first highlight
    ensureSpace(19);

    drawTwoColumnHeader({
      leftText: cleanText(job.role),
      leftFontSize: 9.2,
      leftColor: brandDark,
      rightText: cleanText(job.period),
      rightFontSize: 8.2,
      rightColor: brandAccent,
      rightBold: true,
      lineHeight: 4.0,
    });

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.2);
    doc.setTextColor(...textMuted);
    const companyLines: string[] = doc.splitTextToSize(
      `${cleanText(job.company)}  |  ${cleanText(job.location)}`,
      contentWidth
    );
    drawWrappedLines(companyLines, marginX, 3.7, true);
    y += 0.8;

    job.highlights.forEach((bullet) => {
      drawBulletItem(bullet, 8.15, 3.55, 1.0);
    });

    if (idx < profileData.experience.length - 1) {
      y += 2.6;
    } else {
      y += 2.2;
    }
  });

  // ==========================================
  // EDUCATION & ACADEMIC BACKGROUND
  // ==========================================
  drawSectionHeading('Education & Academic Background', 18);

  profileData.education.forEach((edu, idx) => {
    ensureSpace(14);

    drawTwoColumnHeader({
      leftText: cleanText(edu.degree),
      leftFontSize: 8.7,
      leftColor: brandDark,
      rightText: cleanText(edu.period),
      rightFontSize: 8.1,
      rightColor: brandAccent,
      rightBold: true,
      lineHeight: 3.7,
    });

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.05);
    doc.setTextColor(...brandBlue);
    doc.text(`${cleanText(edu.institution)} \u2013 ${cleanText(edu.location)}`, marginX, y);
    y += 3.6;

    if (edu.details && edu.details.length > 0) {
      edu.details.forEach((detail) => {
        drawBulletItem(detail, 7.95, 3.3, 0.55);
      });
    }

    y += idx < profileData.education.length - 1 ? 1.5 : 1.7;
  });

  // ==========================================
  // CERTIFICATIONS & VERIFIED CREDENTIALS
  // ==========================================
  drawSectionHeading('Certifications & Verified Credentials', 18);

  profileData.certifications.forEach((cert) => {
    const certName = cleanText(cert.name);
    const certIssuer = cert.issuer ? cleanText(cert.issuer) : '';
    const certUrl = cert.url ? cert.url.trim() : '';
    const linkLabel = certUrl ? 'Verify Certificate' : '';
    const sepText = certIssuer && certUrl ? '  \u00B7  ' : '';
    const maxMetaWidth = contentWidth - 4.6;

    // Measure right-aligned link width so long titles wrap safely without overlapping
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    const linkWidth = linkLabel ? doc.getTextWidth(linkLabel) : 0;
    const maxTitleWidth = contentWidth - 4.6 - (linkWidth ? linkWidth + 5 : 0);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.15);
    const nameLines: string[] = doc.splitTextToSize(certName, maxTitleWidth);

    // Determine whether issuer + URL fit together on one secondary line
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.35);
    const issuerW = certIssuer ? doc.getTextWidth(certIssuer) : 0;
    const sepW = sepText ? doc.getTextWidth(sepText) : 0;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.1);
    const urlW = certUrl ? doc.getTextWidth(certUrl) : 0;
    const metaFitsOneLine = Boolean(certIssuer || certUrl) && issuerW + sepW + urlW <= maxMetaWidth;
    const metaHeight = certIssuer || certUrl ? (metaFitsOneLine ? 3.2 : (certIssuer ? 3.1 : 0) + (certUrl ? 3.2 : 0)) : 0;

    ensureSpace(nameLines.length * 3.4 + metaHeight + 1.0);

    doc.setFillColor(...brandAccent);
    doc.circle(marginX + 1.6, y - 0.85, 0.6, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.15);
    doc.setTextColor(...brandDark);
    doc.text(nameLines[0], marginX + 4.6, y);

    if (certUrl && linkLabel) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.4);
      doc.setTextColor(...brandBlue);
      doc.textWithLink(linkLabel, marginX + contentWidth - linkWidth, y, { url: certUrl });
    }
    y += 3.4;

    if (nameLines.length > 1) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.15);
      doc.setTextColor(...brandDark);
      for (let i = 1; i < nameLines.length; i++) {
        ensureSpace(3.4);
        doc.text(nameLines[i], marginX + 4.6, y);
        y += 3.4;
      }
    }

    if (metaFitsOneLine) {
      let cursorX = marginX + 4.6;
      if (certIssuer) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.35);
        doc.setTextColor(...textMuted);
        doc.text(certIssuer, cursorX, y);
        cursorX += issuerW;
      }
      if (sepText) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.35);
        doc.setTextColor(...ruleColor);
        doc.text(sepText, cursorX, y);
        cursorX += sepW;
      }
      if (certUrl) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.1);
        doc.setTextColor(...brandBlue);
        doc.textWithLink(certUrl, cursorX, y, { url: certUrl });
      }
      y += 3.2;
    } else {
      if (certIssuer) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.35);
        doc.setTextColor(...textMuted);
        doc.text(certIssuer, marginX + 4.6, y);
        y += 3.1;
      }
      if (certUrl) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.1);
        doc.setTextColor(...brandBlue);
        doc.textWithLink(certUrl, marginX + 4.6, y, { url: certUrl });
        y += 3.2;
      }
    }

    y += 0.9;
  });
  y += 1.4;

  // ==========================================
  // HONORS, AWARDS & AFFILIATIONS
  // ==========================================
  drawSectionHeading('Honors, Awards & Professional Affiliations', 14);

  profileData.awards.forEach((award) => {
    const lineText = `${cleanText(award.title)} \u2013 ${cleanText(award.organization)}`;
    const yearStr = cleanText(award.year);
    ensureSpace(4.2);

    doc.setFillColor(...brandAccent);
    doc.circle(marginX + 1.6, y - 0.85, 0.58, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    const yearWidth = doc.getTextWidth(yearStr);
    const maxAwardWidth = contentWidth - 4.6 - yearWidth - 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.0);
    doc.setTextColor(...textDark);
    const awardLines: string[] = doc.splitTextToSize(lineText, maxAwardWidth);
    doc.text(awardLines[0], marginX + 4.6, y);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...textMuted);
    doc.text(yearStr, marginX + contentWidth - yearWidth, y);
    y += 3.5;

    if (awardLines.length > 1) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.0);
      doc.setTextColor(...textDark);
      drawWrappedLines(awardLines.slice(1), marginX + 4.6, 3.35, true);
    }
  });

  if (profileData.memberships.length > 0) {
    y += 0.7;
    ensureSpace(4.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.9);
    const memberLabel = 'Memberships:  ';
    const memberLabelW = doc.getTextWidth(memberLabel);
    doc.setTextColor(...brandBlue);
    doc.text(memberLabel, marginX + 2.5, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.9);
    doc.setTextColor(...textDark);
    const memberLines: string[] = doc.splitTextToSize(
      cleanText(profileData.memberships.join('  |  ')),
      contentWidth - 2.5 - memberLabelW
    );
    drawWrappedLines(memberLines, marginX + 2.5 + memberLabelW, 3.4, true);
  }
  y += 1.9;

  // ==========================================
  // PROVEN METRICS & CASE STUDIES
  // ==========================================
  drawSectionHeading('Selected Case Studies & Systems Metrics', 18);

  profileData.caseStudies.forEach((cs, idx) => {
    const titleStr = `${cleanText(cs.title)} (${cleanText(cs.category)})`;
    const metricStr = `${cleanText(cs.metricValue)}  [${cleanText(cs.metricLabel)}]`;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.85);
    const bodyLines: string[] = doc.splitTextToSize(
      `${cleanText(cs.description)} Impact: ${cleanText(cs.impactText)}`,
      contentWidth - 3.5
    );

    // Ensure title + body stay cleanly together on the same page
    ensureSpace(5 + bodyLines.length * 3.25 + 1.6);

    drawTwoColumnHeader({
      leftText: titleStr,
      leftFontSize: 8.35,
      leftColor: brandDark,
      rightText: metricStr,
      rightFontSize: 7.75,
      rightColor: brandAccent,
      rightBold: true,
      lineHeight: 3.55,
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.85);
    doc.setTextColor(...textDark);
    drawWrappedLines(bodyLines, marginX + 3.0, 3.25, true);

    if (idx < profileData.caseStudies.length - 1) {
      y += 1.65;
    }
  });

  // ==========================================
  // FOOTER & PAGE NUMBERING
  // ==========================================
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    doc.setDrawColor(...ruleColor);
    doc.setLineWidth(0.35);
    doc.line(marginX, footerLineY, marginX + contentWidth, footerLineY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(...textMuted);

    const footerText =
      'Nathaniel (Nate) K. Mina \u2014 Curriculum Vitae & Resume  |  Pure Computers (www.PureComp.Net)';
    doc.text(footerText, marginX, footerLineY + 4.3);

    const pageNumText = `Page ${i} of ${totalPages}`;
    const pageNumWidth = doc.getTextWidth(pageNumText);
    doc.text(pageNumText, marginX + contentWidth - pageNumWidth, footerLineY + 4.3);
  }

  doc.save('Nathaniel_Mina_CV_Resume.pdf');
};
