import { test, expect } from '@playwright/test';
import { ProjectsPage } from '../pages/ProjectsPage.js';
import { Logger } from '../core/logger.js';

test.describe('Projects Bento Grid & Dossier Modal E2E Suite [@module:Projects]', () => {

  test('TC_PRJ_001: [Large 1920px] Bento grid displays all 5 projects at once with flagship span and GitHub CTA', async ({ page }) => {
    Logger.step('TC_PRJ_001: Desktop 3-column bento grid rendering all projects (Large 1920px)');
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');

    const projects = new ProjectsPage(page);
    await projects.section.scrollIntoViewIfNeeded();

    await expect(projects.section).toBeVisible();
    await expect(projects.bentoGrid).toBeVisible();
    await expect(projects.allCards).toHaveCount(5);

    for (let i = 0; i < 5; i++) {
      await expect(projects.getProjectCard(i)).toBeVisible();
    }

    // Lead featured card spans 2 columns on desktop so it is wider than standard tiles
    const leadBox = await projects.getProjectCard(0).boundingBox();
    const standardBox = await projects.getProjectCard(1).boundingBox();
    expect(leadBox).not.toBeNull();
    expect(standardBox).not.toBeNull();
    expect(leadBox.width).toBeGreaterThan(standardBox.width * 1.4);

    await expect(projects.githubCtaLink).toHaveAttribute('href', expect.stringContaining('github.com'));
  });

  test('TC_PRJ_002: [Medium 768px] Bento grid adapts cleanly to 2-column tablet layout without horizontal overflow', async ({ page }) => {
    Logger.step('TC_PRJ_002: Tablet 2-column bento responsiveness (Medium 768px)');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');

    const projects = new ProjectsPage(page);
    await projects.section.scrollIntoViewIfNeeded();

    await expect(projects.allCards).toHaveCount(5);
    await expect(projects.getProjectCard(0)).toBeVisible();
    await expect(projects.getProjectCard(4)).toBeVisible();

    const card1Box = await projects.getProjectCard(1).boundingBox();
    const card2Box = await projects.getProjectCard(2).boundingBox();
    expect(card1Box).not.toBeNull();
    expect(card2Box).not.toBeNull();
    // Cards 1 and 2 sit side-by-side on the same row in 2-column tablet view
    expect(Math.abs(card1Box.y - card2Box.y)).toBeLessThan(10);

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('TC_PRJ_003: [Small 375px] Bento grid stacks into 1 column on mobile with all projects visible', async ({ page }) => {
    Logger.step('TC_PRJ_003: Mobile 1-column stack responsiveness (Small 375px)');
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    const projects = new ProjectsPage(page);
    await projects.section.scrollIntoViewIfNeeded();

    await expect(projects.allCards).toHaveCount(5);
    const card0Box = await projects.getProjectCard(0).boundingBox();
    const card1Box = await projects.getProjectCard(1).boundingBox();
    expect(card0Box).not.toBeNull();
    expect(card1Box).not.toBeNull();
    // Stacked vertically in 1 column
    expect(card1Box.y).toBeGreaterThan(card0Box.y + card0Box.height - 5);

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('TC_PRJ_004: Progressive disclosure truncates card tech chips with "+N" overflow pill', async ({ page }) => {
    Logger.step('TC_PRJ_004: Card progressive disclosure with +N tech overflow badge');
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');

    const projects = new ProjectsPage(page);
    await projects.section.scrollIntoViewIfNeeded();

    // Card 0 has 7 tech items -> 4 visible + "+3"
    await expect(projects.getTechOverflowChip(0)).toHaveText('+3');
    // Card 1 has 7 tech items -> 3 visible + "+4"
    await expect(projects.getTechOverflowChip(1)).toHaveText('+4');
  });

  test('TC_PRJ_005: Clicking card opens Cosmic Dossier modal with full description, all tech chips, and locks body scroll', async ({ page }) => {
    Logger.step('TC_PRJ_005: Open project dossier modal and verify full content & scroll lock');
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');

    const projects = new ProjectsPage(page);
    await projects.section.scrollIntoViewIfNeeded();

    await projects.clickProjectCard(0);
    await expect(projects.modalDialog).toBeVisible();
    await expect(projects.modalHeading).toContainText('Privacy-First Personal Finance Engine');
    await expect(projects.modalDesc).toContainText('layered Clean Architecture');
    await expect(projects.modalTechChips).toHaveCount(7);
    await expect(projects.modalCodeLink).toHaveAttribute('href', expect.stringContaining('github.com'));

    const bodyOverflow = await page.evaluate(() => document.body.style.overflow);
    expect(bodyOverflow).toBe('hidden');

    await projects.closeProjectDossier();
    await expect(projects.modalDialog).toBeHidden();

    const restoredOverflow = await page.evaluate(() => document.body.style.overflow);
    expect(restoredOverflow).toBe('');
  });

  test('TC_PRJ_006: Clicking Details button opens dossier modal and Escape key closes it cleanly', async ({ page }) => {
    Logger.step('TC_PRJ_006: Details button & Escape key dossier modal interaction');
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    const projects = new ProjectsPage(page);
    await projects.section.scrollIntoViewIfNeeded();

    await projects.openProjectDossier(4);
    await expect(projects.modalDialog).toBeVisible();
    await expect(projects.modalHeading).toContainText('Droplink');

    await page.keyboard.press('Escape');
    await expect(projects.modalDialog).toBeHidden();
  });

  test('TC_PRJ_007: Clicking Code link does not trigger dossier modal', async ({ page }) => {
    Logger.step('TC_PRJ_007: Code link stops propagation and keeps dossier modal closed');
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');

    const projects = new ProjectsPage(page);
    await projects.section.scrollIntoViewIfNeeded();

    const codeLink = projects.getCodeLink(0);
    await expect(codeLink).toHaveAttribute('target', '_blank');
    // Prevent opening an external tab while still firing the anchor click handler
    await codeLink.evaluate((el) => {
      el.addEventListener('click', (ev) => ev.preventDefault(), { once: true });
    });
    await codeLink.click();

    await expect(projects.modalDialog).toBeHidden();
  });

  test('TC_PRJ_EC01: [Edge Case] Internal project shows Internal badge on card and inside dossier modal', async ({ page }) => {
    Logger.step('TC_PRJ_EC01: Internal project badge verification');
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');

    const projects = new ProjectsPage(page);
    await projects.section.scrollIntoViewIfNeeded();

    // Project index 2 is the Internal platform project
    await expect(projects.getInternalBadge(2)).toBeVisible();
    await projects.openProjectDossier(2);
    await expect(projects.modalInternalBadge).toBeVisible();
    await projects.closeProjectDossier();
  });

  test('TC_PRJ_008: Pressing Enter on Code link opens the link and keeps dossier modal closed', async ({ page }) => {
    Logger.step('TC_PRJ_008: Keyboard activation of the Code link');
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');

    const projects = new ProjectsPage(page);
    await projects.section.scrollIntoViewIfNeeded();

    const codeLink = projects.getCodeLink(0);
    // Record the click without opening an external tab
    await codeLink.evaluate((el) => {
      el.addEventListener('click', (ev) => {
        ev.preventDefault();
        el.dataset.clicked = 'yes';
      });
    });
    await codeLink.focus();
    await page.keyboard.press('Enter');

    await expect(codeLink).toHaveAttribute('data-clicked', 'yes');
    await expect(projects.modalDialog).toBeHidden();
  });

  test('TC_PRJ_009: Dossier modal takes focus, keeps Tab inside, and returns focus on close', async ({ page }) => {
    Logger.step('TC_PRJ_009: Dossier modal keyboard focus');
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');

    const projects = new ProjectsPage(page);
    await projects.section.scrollIntoViewIfNeeded();

    const card = projects.getProjectCard(0);
    await card.focus();
    await page.keyboard.press('Enter');
    await expect(projects.modalCloseBtn).toBeFocused();

    // Close button and Code link are the only stops, in both directions
    await page.keyboard.press('Tab');
    await expect(projects.modalCodeLink).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(projects.modalCloseBtn).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(projects.modalCodeLink).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(projects.modalDialog).toBeHidden();
    await expect(card).toBeFocused();
  });

  for (const { size, width, height } of [
    { size: 'Small 390px', width: 390, height: 844 },
    { size: 'Medium 1280px', width: 1280, height: 800 },
  ]) {
    test(`TC_PRJ_010: [${size}] Selecting the last project brings its whole card into view`, async ({ page }) => {
      Logger.step(`TC_PRJ_010: Project selection scrolls to the card (${size})`);
      await page.setViewportSize({ width, height });
      await page.goto('/');

      const projects = new ProjectsPage(page);
      await expect(projects.section).toBeAttached();
      await page.evaluate(() => {
        window.dispatchEvent(new CustomEvent('selectProjectSlide', { detail: { index: 4 } }));
      });

      await expect(projects.getProjectCard(4)).toBeInViewport({ ratio: 1 });
    });
  }

  test('TC_PRJ_011: Droplink project links to its live site', async ({ page }) => {
    Logger.step('TC_PRJ_011: Droplink live link');
    await page.goto('/');

    const projects = new ProjectsPage(page);
    await expect(projects.getLiveLink(4)).toHaveAttribute('href', 'https://droplink.kritagya2022.workers.dev/');
    await expect(projects.getLiveLink(4)).toHaveAttribute('target', '_blank');
  });
});
