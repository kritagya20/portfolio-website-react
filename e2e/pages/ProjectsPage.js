import { Logger } from '../core/logger.js';

export class ProjectsPage {
  constructor(page) {
    this.page = page;
  }

  // Locators
  get section() { return this.page.getByTestId('projects__container_section'); }
  get bentoGrid() { return this.page.getByTestId('projects__bento_grid'); }
  get allCards() { return this.page.getByTestId('projects__project_card'); }
  get githubCtaLink() { return this.page.getByTestId('projects__githubCta_link'); }
  get modalDialog() { return this.page.getByTestId('projects__dossier_modal'); }
  get modalOverlay() { return this.page.getByTestId('projects__modal_overlay'); }
  get modalCloseBtn() { return this.page.getByTestId('projects__modalClose_btn'); }
  get modalHeading() { return this.page.getByTestId('projects__modal_heading'); }
  get modalDesc() { return this.page.getByTestId('projects__modal_desc'); }
  get modalTechChips() { return this.modalDialog.locator('.exp-modal-footer .tech'); }
  get modalCodeLink() { return this.page.getByTestId('projects__modalCode_link'); }
  get modalLiveLink() { return this.page.getByTestId('projects__modalLive_link'); }
  get modalInternalBadge() { return this.page.getByTestId('projects__modalInternal_badge'); }

  getProjectCard(index) {
    return this.allCards.nth(index);
  }

  getCardSummary(index) {
    return this.getProjectCard(index).getByTestId('projects__card_summary');
  }

  getCardTechChips(index) {
    return this.getProjectCard(index).locator('[test-id="projects__card_techRow"] .tech');
  }

  getTechOverflowChip(index) {
    return this.getProjectCard(index).getByTestId('projects__tech_overflow');
  }

  getCodeLink(index) {
    return this.getProjectCard(index).getByTestId('projects__code_link');
  }

  getLiveLink(index) {
    return this.getProjectCard(index).getByTestId('projects__live_link');
  }

  getInternalBadge(index) {
    return this.getProjectCard(index).getByTestId('projects__internal_badge');
  }

  getDetailsBtn(index) {
    return this.getProjectCard(index).getByTestId('projects__details_btn');
  }

  // Actions
  async openProjectDossier(index = 0) {
    Logger.info(`Opening project dossier modal for card #${index}`);
    await this.getDetailsBtn(index).click();
    await this.modalDialog.waitFor({ state: 'visible' });
  }

  async clickProjectCard(index = 0) {
    Logger.info(`Clicking project card #${index} directly`);
    await this.getProjectCard(index).click();
    await this.modalDialog.waitFor({ state: 'visible' });
  }

  async closeProjectDossier() {
    Logger.info('Closing project dossier modal');
    await this.modalCloseBtn.click();
    await this.modalDialog.waitFor({ state: 'hidden' });
  }
}
