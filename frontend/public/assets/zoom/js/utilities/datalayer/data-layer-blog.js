function DataLayerBlog() {
}
DataLayerBlog.prototype._init = function () {
  this._FormEvents()
}

DataLayerBlog.prototype._FormEvents = function () {
  this._blogFormSubmitted()
  this._blogFormError()
}

DataLayerBlog.prototype._blogFormSubmitted = function () {
  if (typeof $$epiforms !== 'undefined') {
    $$epiforms(document).ready(function myfunction() {
      $$epiforms("main.debug-blog .EPiServerForms").on("formsSubmitted",
        function (event, param1, param2) {
          let eventData = {
            event : 'blogsubscribe.submit',
            eventCategory: 'blog',
            eventAction: 'blog subscription submit',
            eventLabel: 'submit',
            formType: ' blog subscribe'
          }
          window.dataLayer.push(eventData)
          });
    });
  }
}

DataLayerBlog.prototype._blogFormError = function () {
  if (typeof $$epiforms !== 'undefined') {
    $$epiforms(document).ready(function myfunction() {
      $$epiforms("main.debug-blog .EPiServerForms").on("formsStepValidating",
        function (event) {
          if (!event.isValid) {
            let eventLabelName = document.querySelector('input[data-field-name="email"]')?.parentNode.classList.contains("ValidationFail") ? "email" : "";
            if (!document.querySelector(".newsletter-signup__checkbox-wrap input")?.checked) {
              eventLabelName = eventLabelName ? `${eventLabelName},checkbox` : "checkbox";
            }
            window.dataLayer.push({
              event: 'blogsubscribe.error',
              eventCategory: 'blog',
              eventAction: 'blog subscription error',
              eventLabel: eventLabelName,
              formType: ' blog subscribe'
            });
          }
        });
    });
  }
}
export { DataLayerBlog }
