export const likeCard = (likeButton) => {
  likeButton.classList.toggle("card__like-button_is-active");
};

export const deleteCard = (cardElement) => {
  cardElement.remove();
};

const getTemplate = () => {
  return document
    .getElementById("card-template")
    .content.querySelector(".card")
    .cloneNode(true);
};

export const createCardElement = (
  cardData,
  { onPreviewPicture, onLikeIcon, onDeleteCard }
) => {
  const cardElement = getTemplate();
  const likeButton = cardElement.querySelector(".card__like-button");
  const deleteButton = cardElement.querySelector(".card__control-button_type_delete");
  const cardImage = cardElement.querySelector(".card__image");
  const cardTitle = cardElement.querySelector(".card__title");
  const likeCountElement = cardElement.querySelector(".card__like-count");

  cardImage.src = cardData.link;
  cardImage.alt = cardData.name;
  cardTitle.textContent = cardData.name;

  if (likeCountElement && cardData.likes !== undefined) {
    likeCountElement.textContent = cardData.likes.length;
  }

  if (likeButton && cardData.isLiked) {
    likeButton.classList.add("card__like-button_is-active");
  }

  if (deleteButton && !cardData.isOwn) {
    deleteButton.remove();
  }

  if (onLikeIcon && likeButton) {
    likeButton.addEventListener("click", () => onLikeIcon(likeButton));
  }

  if (onDeleteCard && deleteButton) {
    deleteButton.addEventListener("click", () => onDeleteCard(cardElement));
  }

  if (onPreviewPicture && cardImage) {
    cardImage.addEventListener("click", () => 
      onPreviewPicture({ name: cardData.name, link: cardData.link })
    );
  }

  return cardElement;
};
