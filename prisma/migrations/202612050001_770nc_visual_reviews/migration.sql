-- Append missing authors only; preserve existing reviews, images and other page content.
UPDATE `Product`
SET `pageContent` = JSON_SET(COALESCE(`pageContent`, JSON_OBJECT()), '$.visualReviews',
 JSON_ARRAY_APPEND(COALESCE(JSON_EXTRACT(`pageContent`, '$.visualReviews'), JSON_ARRAY()), '$',
 JSON_OBJECT('author', 'Juan Diaz', 'text', 'Muchas gracias por su puntualidad Ya recibí la encomienda. Me gustó muchooooo. Quede encantado con mi diadema.', 'country', 'Colombia', 'rating', 5, 'image', '', 'photo', '', 'visible', JSON_EXTRACT('true', '$'))))
WHERE (LOWER(`name`) REGEXP '770[[:space:]-]*nc' OR LOWER(`slug`) REGEXP '770[[:space:]-]*nc')
AND (JSON_EXTRACT(`pageContent`, '$.visualReviews') IS NULL OR JSON_TYPE(JSON_EXTRACT(`pageContent`, '$.visualReviews')) = 'ARRAY')
AND JSON_SEARCH(COALESCE(`pageContent`, JSON_OBJECT()), 'one', 'Juan Diaz', NULL, '$.visualReviews[*].author') IS NULL;

UPDATE `Product`
SET `pageContent` = JSON_SET(COALESCE(`pageContent`, JSON_OBJECT()), '$.visualReviews',
 JSON_ARRAY_APPEND(COALESCE(JSON_EXTRACT(`pageContent`, '$.visualReviews'), JSON_ARRAY()), '$',
 JSON_OBJECT('author', 'Cyntia Anndrezz', 'text', 'La calidad de sonido es excelente tal y como caracteriza a jbl, la batería le dura bastante y los graves son profundos así como la calidad para...', 'country', 'Colombia', 'rating', 5, 'image', '', 'photo', '', 'visible', JSON_EXTRACT('true', '$'))))
WHERE (LOWER(`name`) REGEXP '770[[:space:]-]*nc' OR LOWER(`slug`) REGEXP '770[[:space:]-]*nc')
AND (JSON_EXTRACT(`pageContent`, '$.visualReviews') IS NULL OR JSON_TYPE(JSON_EXTRACT(`pageContent`, '$.visualReviews')) = 'ARRAY')
AND JSON_SEARCH(COALESCE(`pageContent`, JSON_OBJECT()), 'one', 'Cyntia Anndrezz', NULL, '$.visualReviews[*].author') IS NULL;

UPDATE `Product`
SET `pageContent` = JSON_SET(COALESCE(`pageContent`, JSON_OBJECT()), '$.visualReviews',
 JSON_ARRAY_APPEND(COALESCE(JSON_EXTRACT(`pageContent`, '$.visualReviews'), JSON_ARRAY()), '$',
 JSON_OBJECT('author', 'Arthur Vilaquez', 'text', 'Muy buen sonido, se siente premium los materiales, la cancelación de sonido es efectiva, tiene buenas características que puedo personalizar desde la app de jbl, no me arrepiento de la compra.', 'country', 'Colombia', 'rating', 5, 'image', '', 'photo', '', 'visible', JSON_EXTRACT('true', '$'))))
WHERE (LOWER(`name`) REGEXP '770[[:space:]-]*nc' OR LOWER(`slug`) REGEXP '770[[:space:]-]*nc')
AND (JSON_EXTRACT(`pageContent`, '$.visualReviews') IS NULL OR JSON_TYPE(JSON_EXTRACT(`pageContent`, '$.visualReviews')) = 'ARRAY')
AND JSON_SEARCH(COALESCE(`pageContent`, JSON_OBJECT()), 'one', 'Arthur Vilaquez', NULL, '$.visualReviews[*].author') IS NULL;

UPDATE `Product`
SET `pageContent` = JSON_SET(COALESCE(`pageContent`, JSON_OBJECT()), '$.visualReviews',
 JSON_ARRAY_APPEND(COALESCE(JSON_EXTRACT(`pageContent`, '$.visualReviews'), JSON_ARRAY()), '$',
 JSON_OBJECT('author', 'Rodrigo Sanchez', 'text', 'Muy lindos la verdad, no les tenia taaanta fe pero me sorprendieron para bien, considero que el volumen y la cancelación de sonido son un golazo y no creo que le falte nada, son comodísimos y me encantan, super recomiendo!!.', 'country', 'Colombia', 'rating', 5, 'image', '', 'photo', '', 'visible', JSON_EXTRACT('true', '$'))))
WHERE (LOWER(`name`) REGEXP '770[[:space:]-]*nc' OR LOWER(`slug`) REGEXP '770[[:space:]-]*nc')
AND (JSON_EXTRACT(`pageContent`, '$.visualReviews') IS NULL OR JSON_TYPE(JSON_EXTRACT(`pageContent`, '$.visualReviews')) = 'ARRAY')
AND JSON_SEARCH(COALESCE(`pageContent`, JSON_OBJECT()), 'one', 'Rodrigo Sanchez', NULL, '$.visualReviews[*].author') IS NULL;

UPDATE `Product`
SET `pageContent` = JSON_SET(COALESCE(`pageContent`, JSON_OBJECT()), '$.visualReviews',
 JSON_ARRAY_APPEND(COALESCE(JSON_EXTRACT(`pageContent`, '$.visualReviews'), JSON_ARRAY()), '$',
 JSON_OBJECT('author', 'Gladys Molina', 'text', 'Los audifonos son muy buenos. Calidad de sonido impecable, para entrenar es bueno con la cancelación de ruido.', 'country', 'Colombia', 'rating', 5, 'image', '', 'photo', '', 'visible', JSON_EXTRACT('true', '$'))))
WHERE (LOWER(`name`) REGEXP '770[[:space:]-]*nc' OR LOWER(`slug`) REGEXP '770[[:space:]-]*nc')
AND (JSON_EXTRACT(`pageContent`, '$.visualReviews') IS NULL OR JSON_TYPE(JSON_EXTRACT(`pageContent`, '$.visualReviews')) = 'ARRAY')
AND JSON_SEARCH(COALESCE(`pageContent`, JSON_OBJECT()), 'one', 'Gladys Molina', NULL, '$.visualReviews[*].author') IS NULL;

UPDATE `Product`
SET `pageContent` = JSON_SET(COALESCE(`pageContent`, JSON_OBJECT()), '$.visualReviews',
 JSON_ARRAY_APPEND(COALESCE(JSON_EXTRACT(`pageContent`, '$.visualReviews'), JSON_ARRAY()), '$',
 JSON_OBJECT('author', 'Sebastian Valado', 'text', 'Excelente producto, muy buen sonido, no es pro pero para el precio muy muy bien. Con la aplicación es otra experiencia modifica el idioma y...', 'country', 'Colombia', 'rating', 5, 'image', '', 'photo', '', 'visible', JSON_EXTRACT('true', '$'))))
WHERE (LOWER(`name`) REGEXP '770[[:space:]-]*nc' OR LOWER(`slug`) REGEXP '770[[:space:]-]*nc')
AND (JSON_EXTRACT(`pageContent`, '$.visualReviews') IS NULL OR JSON_TYPE(JSON_EXTRACT(`pageContent`, '$.visualReviews')) = 'ARRAY')
AND JSON_SEARCH(COALESCE(`pageContent`, JSON_OBJECT()), 'one', 'Sebastian Valado', NULL, '$.visualReviews[*].author') IS NULL;

UPDATE `Product`
SET `pageContent` = JSON_SET(COALESCE(`pageContent`, JSON_OBJECT()), '$.visualReviews',
 JSON_ARRAY_APPEND(COALESCE(JSON_EXTRACT(`pageContent`, '$.visualReviews'), JSON_ARRAY()), '$',
 JSON_OBJECT('author', 'Liandra Valdez', 'text', 'Me encantan, el único punto en contra es que la vincha es un poco tosca y por ende no se acopla a la forma de la cabeza (sobresale un poco) pero no me arrepiento de nada en su compra, aún así se ven muy lindos estéticamente.', 'country', 'Colombia', 'rating', 5, 'image', '', 'photo', '', 'visible', JSON_EXTRACT('true', '$'))))
WHERE (LOWER(`name`) REGEXP '770[[:space:]-]*nc' OR LOWER(`slug`) REGEXP '770[[:space:]-]*nc')
AND (JSON_EXTRACT(`pageContent`, '$.visualReviews') IS NULL OR JSON_TYPE(JSON_EXTRACT(`pageContent`, '$.visualReviews')) = 'ARRAY')
AND JSON_SEARCH(COALESCE(`pageContent`, JSON_OBJECT()), 'one', 'Liandra Valdez', NULL, '$.visualReviews[*].author') IS NULL;

UPDATE `Product`
SET `pageContent` = JSON_SET(COALESCE(`pageContent`, JSON_OBJECT()), '$.visualReviews',
 JSON_ARRAY_APPEND(COALESCE(JSON_EXTRACT(`pageContent`, '$.visualReviews'), JSON_ARRAY()), '$',
 JSON_OBJECT('author', 'Renann Suarez', 'text', 'Excelente producto, superó mis expectativas. La calidad de sonido es increíble, 100% recomendable.', 'country', 'Colombia', 'rating', 5, 'image', '', 'photo', '', 'visible', JSON_EXTRACT('true', '$'))))
WHERE (LOWER(`name`) REGEXP '770[[:space:]-]*nc' OR LOWER(`slug`) REGEXP '770[[:space:]-]*nc')
AND (JSON_EXTRACT(`pageContent`, '$.visualReviews') IS NULL OR JSON_TYPE(JSON_EXTRACT(`pageContent`, '$.visualReviews')) = 'ARRAY')
AND JSON_SEARCH(COALESCE(`pageContent`, JSON_OBJECT()), 'one', 'Renann Suarez', NULL, '$.visualReviews[*].author') IS NULL;
