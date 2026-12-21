// Renders a dish using the team's Dish schema fields (photos, avgRating, category, spiceLevel...).
export default function AiDishCard({ dish }) {
  const photo = dish.photos && dish.photos[0];
  const where = [dish.restaurant?.name, dish.restaurant?.location].filter(Boolean).join(" · ");
  return (
    <article className="dish">
      {photo ? <img src={photo} alt={dish.name} width="260" /> : <div className="noimg">🍲</div>}
      <div className="dish-body">
        <h3>{dish.name}</h3>
        {where && <p className="muted small">{where}</p>}
        {dish.description && <p>{dish.description}</p>}
        {dish.reviewMentions?.length > 0 && <p className="muted small"><em>Reviewers mention: {dish.reviewMentions.join(", ")}</em></p>}
        <p className="meta">
          <strong>Rs. {dish.price}</strong> <span>⭐ {Number(dish.avgRating || 0).toFixed(1)} ({dish.reviewCount || 0} reviews)</span>
        </p>
        <div className="tags">
          {[dish.cuisine, dish.category, ...new Set([...(dish.tags || []), ...(dish.autoTags || [])]), dish.spiceLevel ? `spice: ${dish.spiceLevel}` : null]
            .filter(Boolean).map((t) => <span key={t} className="tag">{t} </span>)}
        </div>
      </div>
    </article>
  );
}

