using UnityEngine;

public class Coin : MonoBehaviour
{
    private bool collected;
    void OnTriggerEnter(Collider other)
    {
        var manager = GameManager.Instance;
        if (collected || manager == null || manager.Finished || other.GetComponent<PlayerController>() == null) return;
        collected = true;
        manager.AddCoin();
        gameObject.SetActive(false);
    }
}
