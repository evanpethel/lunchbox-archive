export default function ListingCard({ listing, onBuy, onAddToCart, inCart = false }) {
  return (
    <div className="listing-card">
      <img src={listing.photoUrl} alt={listing.title} />
      <div className="listing-card-body">
        <h3>{listing.title}</h3>
        <p className="listing-card-meta">{listing.age} · {listing.condition} · {listing.maker}</p>
        <p className="listing-card-price">${listing.price}</p>
        {listing.status === "listed" ? (
          <div className="listing-card-actions">
            <button className="btn-primary btn" onClick={() => onBuy(listing.id)}>Buy</button>
            {onAddToCart && (
              <button
                className="btn btn-outline"
                disabled={inCart}
                onClick={() => onAddToCart(listing.id)}
              >
                {inCart ? "In Cart" : "Add to Cart"}
              </button>
            )}
          </div>
        ) : (
          <p className="sold-label">Sold</p>
        )}
      </div>
    </div>
  )
}
