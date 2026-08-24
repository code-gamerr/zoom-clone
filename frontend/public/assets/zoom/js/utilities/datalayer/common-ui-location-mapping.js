export function checkUiLocation(element) {
  const locationMapping = [
    { selector: '.hero__cta', location: 'Hero Banner' },
    { selector: '.audience-hero__cta', location: 'Audience Hero Banner' },
    { selector: '.module-video-expander__cta', location: 'Video Expander Hero Banner' },
    { selector: '.event-hero__cta', location: 'Event Hero Banner' },
    { selector: '.product-category-hero__cta', location: 'Product Category Hero Banner' },
    { selector: '.industry-reports', location: 'Industry Reports' },
    { selector: '.fdn-image-card, .fdn-image-card__main-container', location: 'Image Card' },
    { selector: '.fdn-video-card, .fdn-video-card__main-container', location: 'Video Card' },
    { selector: '.fdn-blog-card', location: 'Blog Card' },
    { selector: '.fdn-image-cta', location: 'Image CTA' },
    { selector: '.fdn-box-card', location: 'Box Card' },
    { selector: '.fdn-event-card', location: 'Event Card' },
    { selector: '.fdn-text-card', location: 'Text Card' },
    { selector: '.fdn-static-card', location: 'Static Card' },
    { selector: '.fdn-stat-card', location: 'Statistics Card' },
    { selector: '.testimonial-carousel', location: 'Carousel Card' },
    { selector: '.fdn-basic-cta__btn-container', location: 'Sticky Footer CTA' },
    { selector: '.fdn-basic-cta__footnote', location: 'AIC Footnote' },
    { selector: '#zoomfornonprofits', location: 'Nonprofits Discount Program' },
    { selector: '.fdn-copy-block', location: 'Copy Block' },
    { selector: '.fdn-ebook-quote__container', location: 'Ebook Quote' },
    { selector: '.fdn-pricing-card__main-container', location: 'Pricing Card' },
    { selector: '.fdn-alert-banner', location: 'Alert Banner' },
    { selector: '.fdn-form__description', location: 'Form CTA' },
    { selector: '.fdn-resource-link', location: 'Resource Link Group' },
    { selector: '.cta-container ', location: 'CTA Container' },
    { selector: '.fdn-pricingcard-uni-wrapper-container', location: 'Hero Pricing Card' },
    { selector: '.fdn-zdcm-pricing-cards', location: 'Pricing Card' },
    { selector: '.fdn-zdcm-feature-accordion__tab', location: 'CTA Container' },
    { selector: '.fdn-zdcm-feature-accordion', location: 'Feature Accordion Tab' },
    { selector: '.fdn-resource-block', location: 'Resource Card Block' },
    { selector: '.zdcm-top-title-wrapper', location: 'Title Scetion Block' },
    { selector: '.fdn-zdcm-raw-image, .zdcm-zoom-vs-slack-tab', location: 'Comparison Table' },
    { selector: '.zdcm-feature-spotlight', location: 'AIC Banner' },
    { selector: '.zdcm-fdn-announcement-card, .zdcm-fdn-announcement-card .custom-swiper-slider__slide-content', location: "What's New" },
    { selector: '.custom-swiper-slider__slide-content', location: 'Product Carousel' },
    { selector: '.tab-wrapper', location: 'Hero Banner' },
    { selector: '.fdn-zdcm-customer-stories__story-content', location: 'Customer Stories Swiper' },
    { selector: '.fdn-zdcm-customer-stories__grid .grid-card', location: 'Customer stories' }
  ]

  for (const { selector, location } of locationMapping) {
    if (element.closest(selector)) {
      return location
    }
  }

  //SELECTION OF COMPONENT OUTER CONTAINER
  const moduleColumns = element.closest('.module-columns')
  if (moduleColumns) {
    const iconBlock = moduleColumns.querySelectorAll('.fdn-icon-block')
    if (iconBlock) {
      return 'Icon Block Section'
    }
  }

  return ''
}