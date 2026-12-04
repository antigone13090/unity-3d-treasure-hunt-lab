using UnityEngine;

public class TreasureChest : MonoBehaviour
{
    void OnTriggerEnter(Collider other)
    {
        if (other.GetComponent<PlayerController>() != null && GameManager.Instance != null)
            GameManager.Instance.TryWin();
    }
}
