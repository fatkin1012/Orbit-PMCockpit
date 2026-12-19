const prefixSelector = require('postcss-prefix-selector');

module.exports = {
  plugins: [
    prefixSelector({
      prefix: '#plugin-pm-cockpit',
      transform(prefix, selector) {
        if (selector.startsWith(prefix)) {
          return selector;
        }
        return `${prefix} ${selector}`;
      }
    })
  ]
};
