
function HorizontalPositionCache(getElement) {

  var t = this,
    elements = {},
    lefts = {},
    rights = {};

  function e(i) {
    return elements[i] = elements[i] || getElement(i);
  }

  t.left = function (i) {
    return lefts[i] = lefts[i] === undefined ? e(i).position().left : lefts[i];
  };

  t.right = function (i) {
    const w1 = e(i).innerWidth();
    const borderWidth = (e(i).outerWidth() - w1) / 2;
    return rights[i] = rights[i] === undefined ? t.left(i) + w1 + borderWidth : rights[i];
  };

  t.clear = function () {
    elements = {};
    lefts = {};
    rights = {};
  };

}
