import { getUserInfo, getCardList, setUserInfo, setUserAvatar, addNewCard, deleteCard as deleteCardFromServer, changeLikeCardStatus } from "./components/api.js";
import { createCardElement } from "./components/card.js";
import { openModalWindow, closeModalWindow, setCloseModalWindowEventListeners } from "./components/modal.js";
import { enableValidation, clearValidation } from './components/validation.js';

const validationSettings = {
  formSelector: ".popup__form",
  inputSelector: ".popup__input",
  submitButtonSelector: ".popup__button",
  inactiveButtonClass: "popup__button_disabled",
  inputErrorClass: "popup__input_type_error",
  errorClass: "popup__error_visible",
};

const placesWrap = document.querySelector(".places__list");
const profileFormModalWindow = document.querySelector(".popup_type_edit");
const profileForm = profileFormModalWindow.querySelector(".popup__form");
const profileTitleInput = profileForm.querySelector(".popup__input_type_name");
const profileDescriptionInput = profileForm.querySelector(".popup__input_type_description");

const cardFormModalWindow = document.querySelector(".popup_type_new-card");
const cardForm = cardFormModalWindow.querySelector(".popup__form");
const cardNameInput = cardForm.querySelector(".popup__input_type_card-name");
const cardLinkInput = cardForm.querySelector(".popup__input_type_url");

const imageModalWindow = document.querySelector(".popup_type_image");
const imageElement = imageModalWindow.querySelector(".popup__image");
const imageCaption = imageModalWindow.querySelector(".popup__caption");

const openProfileFormButton = document.querySelector(".profile__edit-button");
const openCardFormButton = document.querySelector(".profile__add-button");

const profileTitle = document.querySelector(".profile__title");
const profileDescription = document.querySelector(".profile__description");
const profileAvatar = document.querySelector(".profile__image");

const avatarFormModalWindow = document.querySelector(".popup_type_edit-avatar");
const avatarForm = avatarFormModalWindow.querySelector(".popup__form");
const avatarInput = avatarForm.querySelector(".popup__input");

const logoElement = document.querySelector(".logo");
const usersStatsModalWindow = document.querySelector(".popup_type_info");
const usersStatsModalTitle = usersStatsModalWindow.querySelector(".popup__title");
const usersStatsModalInfoList = usersStatsModalWindow.querySelector(".popup__info");
const usersStatsModalUserList = usersStatsModalWindow.querySelector(".popup__list");
const infoTemplate = document.querySelector("#popup-info-definition-template");
const userTemplate = document.querySelector("#popup-info-user-preview-template");

const removeCardModalWindow = document.querySelector(".popup_type_remove-card");
const removeCardForm = removeCardModalWindow.querySelector(".popup__form");

let currentUserId = "";
let cardToDelete = { element: null, id: null };

Promise.all([getCardList(), getUserInfo()])
  .then(([cards, userData]) => {
    profileTitle.textContent = userData.name;
    profileDescription.textContent = userData.about;
    profileAvatar.style.backgroundImage = `url(${userData.avatar})`;
    currentUserId = userData._id;

    cards.forEach((cardData) => {
      const isOwnCard = cardData.owner._id === currentUserId;
      const isLikedByUser = cardData.likes.some(like => like._id === currentUserId);
      
      const cardElement = createCardElement(
        {
          name: cardData.name,
          link: cardData.link,
          likes: cardData.likes,
          isLiked: isLikedByUser,
          isOwn: isOwnCard,
          _id: cardData._id
        },
        {
          onPreviewPicture: handlePreviewPicture,
          onLikeIcon: (likeButton) => {
            const likeCountElement = cardElement.querySelector(".card__like-count");
            const cardId = cardData._id;
            const isCurrentlyLiked = likeButton.classList.contains("card__like-button_is-active");
            
            changeLikeCardStatus(cardId, isCurrentlyLiked)
              .then((updatedCard) => {
                likeButton.classList.toggle("card__like-button_is-active");
                if (likeCountElement) {
                  likeCountElement.textContent = updatedCard.likes.length;
                }
              })
              .catch((err) => {
                console.log(err);
              });
          },
          onDeleteCard: isOwnCard 
            ? (cardElementToDelete) => {
                cardToDelete = {
                  element: cardElementToDelete,
                  id: cardData._id
                };
                openModalWindow(removeCardModalWindow);
              }
            : null,
        }
      );
      
      placesWrap.append(cardElement);
    });
  })
  .catch((err) => {
    console.log(err);
  });

const handlePreviewPicture = ({ name, link }) => {
  imageElement.src = link;
  imageElement.alt = name;
  imageCaption.textContent = name;
  openModalWindow(imageModalWindow);
};

const formatDate = (date) =>
  date.toLocaleDateString("ru-RU", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

const createInfoString = (term, description) => {
  const infoElement = infoTemplate.content.cloneNode(true);
  infoElement.querySelector(".popup__info-term").textContent = term;
  infoElement.querySelector(".popup__info-description").textContent = description;
  return infoElement;
};

const createUserPreview = (userData, cardCount) => {
  const userElement = userTemplate.content.cloneNode(true);
  const userBadge = userElement.querySelector(".popup__list-item");
  
  userBadge.textContent = userData.name;
  
  return userElement;
};

const handleLogoClick = () => {
  getCardList()
    .then((cards) => {
      usersStatsModalTitle.textContent = "Статистика пользователей";
      usersStatsModalInfoList.innerHTML = "";
      usersStatsModalUserList.innerHTML = "";

      const totalCards = cards.length;
      usersStatsModalInfoList.append(
        createInfoString("Всего карточек:", totalCards.toString())
      );

      if (cards.length > 0) {
        const sortedCards = [...cards].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        const firstCard = sortedCards[0];
        const lastCard = sortedCards[sortedCards.length - 1];
        
        usersStatsModalInfoList.append(
          createInfoString("Первая создана:", formatDate(new Date(firstCard.createdAt)))
        );
        usersStatsModalInfoList.append(
          createInfoString("Последняя создана:", formatDate(new Date(lastCard.createdAt)))
        );
      }

      const userStats = {};
      cards.forEach(card => {
        const userId = card.owner._id;
        if (!userStats[userId]) {
          userStats[userId] = {
            user: card.owner,
            count: 0
          };
        }
        userStats[userId].count++;
      });

      const users = Object.values(userStats);
      const totalUsers = users.length;
      usersStatsModalInfoList.append(
        createInfoString("Всего пользователей:", totalUsers.toString())
      );

      let maxCards = 0;
      users.forEach(userStat => {
        if (userStat.count > maxCards) {
          maxCards = userStat.count;
        }
      });
      
      usersStatsModalInfoList.append(
        createInfoString("Максимум карточек от одного:", maxCards.toString())
      );

      users.forEach(userStat => {
        usersStatsModalUserList.append(
          createUserPreview(userStat.user, userStat.count)
        );
      });

      openModalWindow(usersStatsModalWindow);
    })
    .catch((err) => {
      console.log(err);
    });
};

const handleRemoveCardConfirm = (evt) => {
  evt.preventDefault();
  const submitButton = removeCardForm.querySelector(".popup__button");
  const originalText = submitButton.textContent;
  submitButton.textContent = "Удаление...";
  
  if (cardToDelete.id && cardToDelete.element) {
    deleteCardFromServer(cardToDelete.id)
      .then(() => {
        cardToDelete.element.remove();
        closeModalWindow(removeCardModalWindow);
        submitButton.textContent = originalText;
        cardToDelete = { element: null, id: null };
      })
      .catch((err) => {
        console.log(err);
        submitButton.textContent = originalText;
      });
  }
};

const handleProfileFormSubmit = (evt) => {
  evt.preventDefault();
  const submitButton = profileForm.querySelector(".popup__button");
  const originalText = submitButton.textContent;
  submitButton.textContent = "Сохранение...";
  
  setUserInfo({
    name: profileTitleInput.value,
    about: profileDescriptionInput.value,
  })
    .then((userData) => {
      profileTitle.textContent = userData.name;
      profileDescription.textContent = userData.about;
      closeModalWindow(profileFormModalWindow);
      submitButton.textContent = originalText;
    })
    .catch((err) => {
      console.log(err);
      submitButton.textContent = originalText;
    });
};

const handleAvatarFromSubmit = (evt) => {
  evt.preventDefault();
  const submitButton = avatarForm.querySelector(".popup__button");
  const originalText = submitButton.textContent;
  submitButton.textContent = "Сохранение...";
  
  setUserAvatar({
    avatar: avatarInput.value,
  })
    .then((userData) => {
      profileAvatar.style.backgroundImage = `url(${userData.avatar})`;
      closeModalWindow(avatarFormModalWindow);
      submitButton.textContent = originalText;
      avatarForm.reset();
    })
    .catch((err) => {
      console.log(err);
      submitButton.textContent = originalText;
    });
};

const handleCardFormSubmit = (evt) => {
  evt.preventDefault();
  const submitButton = cardForm.querySelector(".popup__button");
  const originalText = submitButton.textContent;
  submitButton.textContent = "Создание...";
  
  addNewCard({
    name: cardNameInput.value,
    link: cardLinkInput.value,
  })
    .then((newCard) => {
      const isOwnCard = newCard.owner._id === currentUserId;
      const isLikedByUser = newCard.likes.some(like => like._id === currentUserId);
      
      const cardElement = createCardElement(
        {
          name: newCard.name,
          link: newCard.link,
          likes: newCard.likes,
          isLiked: isLikedByUser,
          isOwn: isOwnCard,
          _id: newCard._id
        },
        {
          onPreviewPicture: handlePreviewPicture,
          onLikeIcon: (likeButton) => {
            const likeCountElement = cardElement.querySelector(".card__like-count");
            const cardId = newCard._id;
            const isCurrentlyLiked = likeButton.classList.contains("card__like-button_is-active");
            
            changeLikeCardStatus(cardId, isCurrentlyLiked)
              .then((updatedCard) => {
                likeButton.classList.toggle("card__like-button_is-active");
                if (likeCountElement) {
                  likeCountElement.textContent = updatedCard.likes.length;
                }
              })
              .catch((err) => {
                console.log(err);
              });
          },
          onDeleteCard: isOwnCard 
            ? (cardElementToDelete) => {
                cardToDelete = {
                  element: cardElementToDelete,
                  id: newCard._id
                };
                openModalWindow(removeCardModalWindow);
              }
            : null,
        }
      );
      
      placesWrap.prepend(cardElement);
      closeModalWindow(cardFormModalWindow);
      cardForm.reset();
      submitButton.textContent = originalText;
    })
    .catch((err) => {
      console.log(err);
      submitButton.textContent = originalText;
    });
};

profileForm.addEventListener("submit", handleProfileFormSubmit);
cardForm.addEventListener("submit", handleCardFormSubmit);
avatarForm.addEventListener("submit", handleAvatarFromSubmit);
removeCardForm.addEventListener("submit", handleRemoveCardConfirm);

openProfileFormButton.addEventListener("click", () => {
  profileTitleInput.value = profileTitle.textContent;
  profileDescriptionInput.value = profileDescription.textContent;
  clearValidation(profileForm, validationSettings); 
  openModalWindow(profileFormModalWindow);
});

profileAvatar.addEventListener("click", () => {
  avatarForm.reset();
  clearValidation(avatarForm, validationSettings); 
  openModalWindow(avatarFormModalWindow);
});

openCardFormButton.addEventListener("click", () => {
  cardForm.reset();
  clearValidation(cardForm, validationSettings); 
  openModalWindow(cardFormModalWindow);
});

logoElement.addEventListener("click", handleLogoClick);

const allPopups = document.querySelectorAll(".popup");
allPopups.forEach((popup) => {
  setCloseModalWindowEventListeners(popup);
});

enableValidation(validationSettings);
